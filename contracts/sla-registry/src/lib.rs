#![no_std]

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contractmeta, contracttype, Address,
    BytesN, Env, String, Symbol,
};

const DAY_IN_LEDGERS: u32 = 17_280;
const LIFETIME_THRESHOLD: u32 = 30 * DAY_IN_LEDGERS;
const LIFETIME_BUMP: u32 = 120 * DAY_IN_LEDGERS;
const MAX_ESCROW_ID_LEN: u32 = 64;
const BPS_SCALE: u64 = 10_000;

contractmeta!(key = "binver", val = "1.1.0");
contractmeta!(key = "source_repo", val = "github:r-json/Tingi402");

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Outcome {
    Released,
    Refunded,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RecordOutcomeInput {
    pub job_id: Symbol,
    pub provider: Address,
    pub caller: Address,
    pub escrow_id: String,
    pub response_hash: BytesN<32>,
    pub outcome: Outcome,
    pub amount_stroops: i128,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SlaRecord {
    pub job_id: Symbol,
    pub provider: Address,
    pub caller: Address,
    pub escrow_id: String,
    pub response_hash: BytesN<32>,
    pub outcome: Outcome,
    pub amount_stroops: i128,
    pub ledger_ts: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ProviderStats {
    pub provider: Address,
    pub released_count: u32,
    pub refunded_count: u32,
    pub total_volume_stroops: i128,
    pub reliability_bps: u32,
}

#[contracttype]
#[derive(Clone)]
enum DataKey {
    Admin,
    Record(Symbol),
    Stats(Address),
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum SlaError {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    Unauthorized = 3,
    DuplicateJobId = 4,
    InvalidAmount = 5,
    ArithmeticOverflow = 6,
    InvalidEscrowId = 7,
}

#[contractevent(topics = ["tingi_sla", "recorded"])]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SlaRecordedEvent {
    #[topic]
    pub provider: Address,
    pub job_id: Symbol,
    pub escrow_id: String,
    pub outcome: Outcome,
    pub amount_stroops: i128,
    pub reliability_bps: u32,
}

#[contract]
pub struct TingiSlaRegistry;

#[contractimpl]
impl TingiSlaRegistry {
    /// Atomic CAP-58 constructor setting the authorized SLA outcome recorder/admin at deploy time.
    pub fn __constructor(env: Env, admin: Address) {
        env.storage().instance().set(&DataKey::Admin, &admin);
        env.storage()
            .instance()
            .extend_ttl(LIFETIME_THRESHOLD, LIFETIME_BUMP);
    }

    /// Returns the configured admin/recorder address if initialized.
    pub fn get_admin(env: Env) -> Option<Address> {
        env.storage().instance().get(&DataKey::Admin)
    }

    /// Anchors an immutable Trustless Work SLA outcome and atomically updates provider reliability.
    pub fn record_outcome(
        env: Env,
        recorder: Address,
        record_input: RecordOutcomeInput,
    ) -> Result<SlaRecord, SlaError> {
        let admin: Address = env
            .storage()
            .instance()
            .get(&DataKey::Admin)
            .ok_or(SlaError::NotInitialized)?;

        if recorder != admin {
            return Err(SlaError::Unauthorized);
        }
        admin.require_auth();

        validate_record_input(&record_input)?;

        let record_key = DataKey::Record(record_input.job_id.clone());
        if env.storage().persistent().has(&record_key) {
            return Err(SlaError::DuplicateJobId);
        }

        let record = SlaRecord {
            job_id: record_input.job_id,
            provider: record_input.provider,
            caller: record_input.caller,
            escrow_id: record_input.escrow_id,
            response_hash: record_input.response_hash,
            outcome: record_input.outcome,
            amount_stroops: record_input.amount_stroops,
            ledger_ts: env.ledger().timestamp(),
        };

        let stats = update_provider_stats(&env, &record)?;

        env.storage().persistent().set(&record_key, &record);
        env.storage()
            .persistent()
            .extend_ttl(&record_key, LIFETIME_THRESHOLD, LIFETIME_BUMP);
        env.storage()
            .instance()
            .extend_ttl(LIFETIME_THRESHOLD, LIFETIME_BUMP);

        SlaRecordedEvent {
            provider: record.provider.clone(),
            job_id: record.job_id.clone(),
            escrow_id: record.escrow_id.clone(),
            outcome: record.outcome,
            amount_stroops: record.amount_stroops,
            reliability_bps: stats.reliability_bps,
        }
        .publish(&env);

        Ok(record)
    }

    /// Looks up an immutable on-chain SLA record by its job identifier.
    pub fn get_record(env: Env, job_id: Symbol) -> Option<SlaRecord> {
        env.storage().persistent().get(&DataKey::Record(job_id))
    }

    /// Reads a provider's verified on-chain uptime and settlement stats before paying.
    pub fn get_provider_stats(env: Env, provider: Address) -> ProviderStats {
        let key = DataKey::Stats(provider.clone());
        env.storage()
            .persistent()
            .get(&key)
            .unwrap_or(ProviderStats {
                provider,
                released_count: 0,
                refunded_count: 0,
                total_volume_stroops: 0,
                reliability_bps: 0,
            })
    }
}

fn validate_record_input(input: &RecordOutcomeInput) -> Result<(), SlaError> {
    if input.amount_stroops <= 0 {
        return Err(SlaError::InvalidAmount);
    }
    let escrow_len = input.escrow_id.len();
    if escrow_len == 0 || escrow_len > MAX_ESCROW_ID_LEN {
        return Err(SlaError::InvalidEscrowId);
    }
    Ok(())
}

fn update_provider_stats(env: &Env, record: &SlaRecord) -> Result<ProviderStats, SlaError> {
    let key = DataKey::Stats(record.provider.clone());
    let mut stats: ProviderStats = env
        .storage()
        .persistent()
        .get(&key)
        .unwrap_or(ProviderStats {
            provider: record.provider.clone(),
            released_count: 0,
            refunded_count: 0,
            total_volume_stroops: 0,
            reliability_bps: 0,
        });

    match record.outcome {
        Outcome::Released => {
            stats.released_count = stats
                .released_count
                .checked_add(1)
                .ok_or(SlaError::ArithmeticOverflow)?;
        }
        Outcome::Refunded => {
            stats.refunded_count = stats
                .refunded_count
                .checked_add(1)
                .ok_or(SlaError::ArithmeticOverflow)?;
        }
    }
    stats.total_volume_stroops = stats
        .total_volume_stroops
        .checked_add(record.amount_stroops)
        .ok_or(SlaError::ArithmeticOverflow)?;
    stats.reliability_bps = compute_reliability_bps(stats.released_count, stats.refunded_count)?;

    env.storage().persistent().set(&key, &stats);
    env.storage()
        .persistent()
        .extend_ttl(&key, LIFETIME_THRESHOLD, LIFETIME_BUMP);
    Ok(stats)
}

fn compute_reliability_bps(released: u32, refunded: u32) -> Result<u32, SlaError> {
    let total = u64::from(released)
        .checked_add(u64::from(refunded))
        .ok_or(SlaError::ArithmeticOverflow)?;
    if total == 0 {
        return Ok(0);
    }
    let numerator = u64::from(released)
        .checked_mul(BPS_SCALE)
        .ok_or(SlaError::ArithmeticOverflow)?;
    let bps = numerator
        .checked_div(total)
        .ok_or(SlaError::ArithmeticOverflow)?;
    u32::try_from(bps).map_err(|_| SlaError::ArithmeticOverflow)
}

#[cfg(test)]
mod test;
