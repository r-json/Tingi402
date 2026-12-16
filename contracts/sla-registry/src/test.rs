#![cfg(test)]
extern crate std;

use super::*;
use soroban_sdk::{
    symbol_short,
    testutils::{
        storage::{Instance as _, Persistent as _},
        Address as _, AuthorizedFunction, AuthorizedInvocation, Events as _, Ledger as _,
    },
    Address, BytesN, Env, Event as _, IntoVal, String, Symbol,
};

const TESTNET_MAX_ENTRY_TTL: u32 = 3_110_400;
const TESTNET_MIN_PERSISTENT_TTL: u32 = 120_960;

fn setup_env() -> Env {
    let env = Env::default();
    env.ledger().with_mut(|li| {
        li.timestamp = 1_765_000_000;
        li.sequence_number = 100;
        li.min_persistent_entry_ttl = TESTNET_MIN_PERSISTENT_TTL;
        li.max_entry_ttl = TESTNET_MAX_ENTRY_TTL;
    });
    env
}

fn setup_contract() -> (Env, Address, TingiSlaRegistryClient<'static>, Address) {
    let env = setup_env();
    env.mock_all_auths();
    let admin = Address::generate(&env);
    let contract_id = env.register(TingiSlaRegistry, (admin.clone(),));
    let client = TingiSlaRegistryClient::new(&env, &contract_id);
    (env, contract_id, client, admin)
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
fn test_constructor_sets_admin_and_extends_instance_ttl() {
    let (env, contract_id, client, admin) = setup_contract();
    assert_eq!(client.get_admin(), Some(admin));

    let instance_ttl = env.as_contract(&contract_id, || env.storage().instance().get_ttl());
    assert!(
        instance_ttl >= LIFETIME_BUMP,
        "expected instance TTL >= {LIFETIME_BUMP}, got {instance_ttl}"
    );
}

#[test]
fn test_record_released_stores_hash_emits_event_and_verifies_auth_tree() {
    let (env, contract_id, client, admin) = setup_contract();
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

    // Assert exact authorization tree per SDF testing.md (do not rely blindly on mock_all_auths)
    assert_eq!(
        env.auths(),
        std::vec![(
            admin.clone(),
            AuthorizedInvocation {
                function: AuthorizedFunction::Contract((
                    contract_id.clone(),
                    Symbol::new(&env, "record_outcome"),
                    (&admin, &input).into_val(&env),
                )),
                sub_invocations: std::vec![],
            },
        )]
    );

    // Assert exact #[contractevent] XDR emission
    let expected_event = SlaRecordedEvent {
        provider: provider.clone(),
        job_id: symbol_short!("job_rel1"),
        escrow_id: input.escrow_id.clone(),
        outcome: Outcome::Released,
        amount_stroops: 10_000_000,
        reliability_bps: 10_000,
    };
    assert_eq!(
        env.events().all(),
        std::vec![expected_event.to_xdr(&env, &contract_id)]
    );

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
    let (env, _contract_id, client, admin) = setup_contract();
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
fn test_persistent_and_instance_ttls_extend_on_creation_and_after_ledger_advance() {
    let (env, contract_id, client, admin) = setup_contract();
    let provider = Address::generate(&env);
    let caller = Address::generate(&env);
    let job_1 = symbol_short!("job_ttl1");
    let input_1 = sample_input(
        &env,
        job_1.clone(),
        &provider,
        &caller,
        Outcome::Released,
        10,
    );

    client.record_outcome(&admin, &input_1);

    let (inst_ttl_1, rec_ttl_1, stats_ttl_1) = env.as_contract(&contract_id, || {
        (
            env.storage().instance().get_ttl(),
            env.storage().persistent().get_ttl(&DataKey::Record(job_1)),
            env.storage()
                .persistent()
                .get_ttl(&DataKey::Stats(provider.clone())),
        )
    });
    assert!(inst_ttl_1 >= LIFETIME_BUMP);
    assert!(rec_ttl_1 >= LIFETIME_BUMP);
    assert!(stats_ttl_1 >= LIFETIME_BUMP);

    // Advance ledgers so remaining TTL drops below LIFETIME_THRESHOLD (~30 days), then re-bump
    env.ledger().with_mut(|li| {
        li.sequence_number += LIFETIME_BUMP - LIFETIME_THRESHOLD + 500;
    });
    let job_2 = symbol_short!("job_ttl2");
    let input_2 = sample_input(
        &env,
        job_2.clone(),
        &provider,
        &caller,
        Outcome::Released,
        10,
    );
    client.record_outcome(&admin, &input_2);

    let (inst_ttl_2, rec_ttl_2, stats_ttl_2) = env.as_contract(&contract_id, || {
        (
            env.storage().instance().get_ttl(),
            env.storage().persistent().get_ttl(&DataKey::Record(job_2)),
            env.storage()
                .persistent()
                .get_ttl(&DataKey::Stats(provider.clone())),
        )
    });
    assert!(inst_ttl_2 >= LIFETIME_BUMP);
    assert!(rec_ttl_2 >= LIFETIME_BUMP);
    assert!(stats_ttl_2 >= LIFETIME_BUMP);
}

#[test]
fn test_duplicate_job_id_rejected() {
    let (env, _contract_id, client, admin) = setup_contract();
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
    let (env, _contract_id, client, _admin) = setup_contract();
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
#[should_panic(expected = "HostError: Error(Auth, InvalidAction)")]
fn test_missing_admin_signature_rejected_by_host_auth() {
    let env = setup_env();
    // Deliberately do NOT call env.mock_all_auths()
    let admin = Address::generate(&env);
    let contract_id = env.register(TingiSlaRegistry, (admin.clone(),));
    let client = TingiSlaRegistryClient::new(&env, &contract_id);
    let provider = Address::generate(&env);
    let caller = Address::generate(&env);
    let input = sample_input(
        &env,
        symbol_short!("job_noau"),
        &provider,
        &caller,
        Outcome::Released,
        10_000_000,
    );

    client.record_outcome(&admin, &input);
}

#[test]
fn test_non_positive_amount_rejected() {
    let (env, _contract_id, client, admin) = setup_contract();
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
fn test_empty_and_oversized_escrow_id_rejected() {
    let (env, _contract_id, client, admin) = setup_contract();
    let provider = Address::generate(&env);
    let caller = Address::generate(&env);

    let mut empty_escrow = sample_input(
        &env,
        symbol_short!("job_emp"),
        &provider,
        &caller,
        Outcome::Released,
        10_000_000,
    );
    empty_escrow.escrow_id = String::from_str(&env, "");
    assert_eq!(
        client.try_record_outcome(&admin, &empty_escrow),
        Err(Ok(SlaError::InvalidEscrowId))
    );

    let mut oversized_escrow = sample_input(
        &env,
        symbol_short!("job_big"),
        &provider,
        &caller,
        Outcome::Released,
        10_000_000,
    );
    oversized_escrow.escrow_id = String::from_str(
        &env,
        "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    );
    assert_eq!(
        client.try_record_outcome(&admin, &oversized_escrow),
        Err(Ok(SlaError::InvalidEscrowId))
    );
}

#[test]
fn test_arithmetic_overflow_returns_typed_error_instead_of_clamping() {
    let (env, contract_id, client, admin) = setup_contract();
    let provider = Address::generate(&env);
    let caller = Address::generate(&env);

    // 1. Volume overflow (i128::MAX + 1)
    let max_input = sample_input(
        &env,
        symbol_short!("job_max1"),
        &provider,
        &caller,
        Outcome::Released,
        i128::MAX,
    );
    client.record_outcome(&admin, &max_input);

    let overflow_vol = sample_input(
        &env,
        symbol_short!("job_max2"),
        &provider,
        &caller,
        Outcome::Released,
        1,
    );
    assert_eq!(
        client.try_record_outcome(&admin, &overflow_vol),
        Err(Ok(SlaError::ArithmeticOverflow))
    );
    assert_eq!(client.get_record(&symbol_short!("job_max2")), None);

    // 2. Counter overflow (released_count == u32::MAX)
    let provider_counter = Address::generate(&env);
    env.as_contract(&contract_id, || {
        env.storage().persistent().set(
            &DataKey::Stats(provider_counter.clone()),
            &ProviderStats {
                provider: provider_counter.clone(),
                released_count: u32::MAX,
                refunded_count: 0,
                total_volume_stroops: 100,
                reliability_bps: 10_000,
            },
        );
    });
    let overflow_count = sample_input(
        &env,
        symbol_short!("job_u32"),
        &provider_counter,
        &caller,
        Outcome::Released,
        10,
    );
    assert_eq!(
        client.try_record_outcome(&admin, &overflow_count),
        Err(Ok(SlaError::ArithmeticOverflow))
    );
}

#[test]
fn test_empty_provider_stats_returns_zeros() {
    let (env, _contract_id, client, _admin) = setup_contract();
    let provider = Address::generate(&env);

    assert_eq!(client.get_record(&symbol_short!("job_none")), None);

    let stats = client.get_provider_stats(&provider);
    assert_eq!(stats.released_count, 0);
    assert_eq!(stats.refunded_count, 0);
    assert_eq!(stats.total_volume_stroops, 0);
    assert_eq!(stats.reliability_bps, 0);
}
