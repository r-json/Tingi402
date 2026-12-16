#![cfg(test)]

use super::*;
use soroban_sdk::{
    symbol_short,
    testutils::{Address as _, Ledger as _},
    Address, BytesN, Env, String,
};

fn setup_contract() -> (Env, TingiSlaRegistryClient<'static>, Address) {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().with_mut(|li| {
        li.timestamp = 1_765_000_000;
    });
    let contract_id = env.register(TingiSlaRegistry, ());
    let client = TingiSlaRegistryClient::new(&env, &contract_id);
    let admin = Address::generate(&env);
    client.init(&admin);
    (env, client, admin)
}

fn sample_input(
    env: &Env,
    job_id: Symbol,
    provider: &Address,
    caller: &Address,
    outcome: Outcome,
    amount_stroops: i128,
) -> RecordOutcomeInput {
    RecordOutcomeInput {
        job_id,
        provider: provider.clone(),
        caller: caller.clone(),
        escrow_id: String::from_str(
            env,
            "CALVWHKBNQJTZNGIVE2YQNRREKTR54BRK6DH4WW3B4DOJE3SO4OHAYUC",
        ),
        response_hash: BytesN::from_array(env, &[0xAB; 32]),
        outcome,
        amount_stroops,
    }
}

#[test]
fn test_init_succeeds_once_and_rejects_double_init() {
    let (env, client, admin) = setup_contract();
    assert_eq!(client.get_admin(), Some(admin.clone()));

    let second_admin = Address::generate(&env);
    let err = client.try_init(&second_admin);
    assert_eq!(err, Err(Ok(SlaError::AlreadyInitialized)));
    assert_eq!(client.get_admin(), Some(admin));
}

#[test]
fn test_record_released_outcome_stores_hash_and_full_reliability() {
    let (env, client, admin) = setup_contract();
    let provider = Address::generate(&env);
    let caller = Address::generate(&env);
    let input = sample_input(
        &env,
        symbol_short!("job_rel1"),
        &provider,
        &caller,
        Outcome::Released,
        10_000_000,
    );

    let saved = client.record_outcome(&admin, &input);
    assert_eq!(saved.response_hash, BytesN::from_array(&env, &[0xAB; 32]));
    assert_eq!(saved.outcome, Outcome::Released);
    assert_eq!(saved.amount_stroops, 10_000_000);
    assert_eq!(saved.ledger_ts, 1_765_000_000);

    let fetched = client.get_record(&symbol_short!("job_rel1")).unwrap();
    assert_eq!(fetched, saved);

    let stats = client.get_provider_stats(&provider);
    assert_eq!(stats.released_count, 1);
    assert_eq!(stats.refunded_count, 0);
    assert_eq!(stats.total_volume_stroops, 10_000_000);
    assert_eq!(stats.reliability_bps, 10_000);
}

#[test]
fn test_record_refunded_outcome_recalculates_reliability_bps() {
    let (env, client, admin) = setup_contract();
    let provider = Address::generate(&env);
    let caller = Address::generate(&env);

    let release_input = sample_input(
        &env,
        symbol_short!("job_ok"),
        &provider,
        &caller,
        Outcome::Released,
        10_000_000,
    );
    client.record_outcome(&admin, &release_input);

    let refund_input = sample_input(
        &env,
        symbol_short!("job_500"),
        &provider,
        &caller,
        Outcome::Refunded,
        10_000_000,
    );
    client.record_outcome(&admin, &refund_input);

    let stats = client.get_provider_stats(&provider);
    assert_eq!(stats.released_count, 1);
    assert_eq!(stats.refunded_count, 1);
    assert_eq!(stats.total_volume_stroops, 20_000_000);
    assert_eq!(stats.reliability_bps, 5_000);
}

#[test]
fn test_duplicate_job_id_rejected() {
    let (env, client, admin) = setup_contract();
    let provider = Address::generate(&env);
    let caller = Address::generate(&env);
    let input = sample_input(
        &env,
        symbol_short!("job_dup"),
        &provider,
        &caller,
        Outcome::Released,
        10_000_000,
    );

    client.record_outcome(&admin, &input);
    let duplicate = client.try_record_outcome(&admin, &input);
    assert_eq!(duplicate, Err(Ok(SlaError::DuplicateJobId)));
}

#[test]
fn test_unauthorized_recorder_rejected() {
    let (env, client, _admin) = setup_contract();
    let stranger = Address::generate(&env);
    let provider = Address::generate(&env);
    let caller = Address::generate(&env);
    let input = sample_input(
        &env,
        symbol_short!("job_unau"),
        &provider,
        &caller,
        Outcome::Released,
        10_000_000,
    );

    let err = client.try_record_outcome(&stranger, &input);
    assert_eq!(err, Err(Ok(SlaError::Unauthorized)));
}

#[test]
fn test_non_positive_amount_rejected() {
    let (env, client, admin) = setup_contract();
    let provider = Address::generate(&env);
    let caller = Address::generate(&env);

    let zero_input = sample_input(
        &env,
        symbol_short!("job_zero"),
        &provider,
        &caller,
        Outcome::Released,
        0,
    );
    assert_eq!(
        client.try_record_outcome(&admin, &zero_input),
        Err(Ok(SlaError::InvalidAmount))
    );

    let neg_input = sample_input(
        &env,
        symbol_short!("job_neg"),
        &provider,
        &caller,
        Outcome::Refunded,
        -500,
    );
    assert_eq!(
        client.try_record_outcome(&admin, &neg_input),
        Err(Ok(SlaError::InvalidAmount))
    );
}

#[test]
fn test_uninitialized_rejected_and_empty_provider_stats() {
    let env = Env::default();
    env.mock_all_auths();
    let contract_id = env.register(TingiSlaRegistry, ());
    let client = TingiSlaRegistryClient::new(&env, &contract_id);

    let recorder = Address::generate(&env);
    let provider = Address::generate(&env);
    let caller = Address::generate(&env);
    let input = sample_input(
        &env,
        symbol_short!("job_pre"),
        &provider,
        &caller,
        Outcome::Released,
        10_000_000,
    );

    assert_eq!(
        client.try_record_outcome(&recorder, &input),
        Err(Ok(SlaError::NotInitialized))
    );
    assert_eq!(client.get_record(&symbol_short!("job_pre")), None);

    let stats = client.get_provider_stats(&provider);
    assert_eq!(stats.released_count, 0);
    assert_eq!(stats.refunded_count, 0);
    assert_eq!(stats.total_volume_stroops, 0);
    assert_eq!(stats.reliability_bps, 0);
}
