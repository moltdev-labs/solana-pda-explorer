//! # Escrow Account Pattern
//! 
//! This example demonstrates a secure escrow pattern using PDAs.
//! Escrow accounts hold funds temporarily during trades or agreements.

use solana_program::{
    account_info::AccountInfo,
    entrypoint::ProgramResult,
    msg,
    program_error::ProgramError,
    pubkey::Pubkey,
};

/// Escrow account structure
#[derive(Debug, Clone)]
pub struct Escrow {
    /// The party initializing the escrow
    pub initializer: Pubkey,
    /// The expected counterparty
    pub counterparty: Pubkey,
    /// Amount of tokens being escrowed
    pub amount: u64,
    /// Unique identifier for this escrow
    pub trade_id: u64,
    /// Whether the escrow is active
    pub is_active: bool,
    /// Bump seed for PDA verification
    pub bump: u8,
}

impl Escrow {
    pub const SEED_PREFIX: &'static [u8] = b"escrow";
}

/// Derives an escrow PDA
/// 
/// Seeds: ["escrow", initializer_pubkey, trade_id_bytes]
/// 
/// This ensures:
/// - Each initializer can have multiple escrows (via trade_id)
/// - Same trade_id from different users = different PDAs
pub fn derive_escrow_pda(
    initializer: &Pubkey,
    trade_id: u64,
    program_id: &Pubkey,
) -> (Pubkey, u8) {
    let trade_id_bytes = trade_id.to_le_bytes();
    let seeds = &[
        Escrow::SEED_PREFIX,
        initializer.as_ref(),
        trade_id_bytes.as_ref(),
    ];
    Pubkey::find_program_address(seeds, program_id)
}

/// Validates an escrow account
pub fn validate_escrow_account(
    account: &AccountInfo,
    expected_initializer: &Pubkey,
    expected_trade_id: u64,
    program_id: &Pubkey,
) -> ProgramResult {
    let (expected_pda, _) = derive_escrow_pda(
        expected_initializer,
        expected_trade_id,
        program_id,
    );
    
    if account.key != &expected_pda {
        msg!(
            "Invalid escrow account. Expected: {}, Got: {}",
            expected_pda,
            account.key
        );
        return Err(ProgramError::InvalidSeeds);
    }
    
    Ok(())
}

/// Example: Initialize escrow
pub fn initialize_escrow(
    program_id: &Pubkey,
    escrow_account: &AccountInfo,
    initializer: &AccountInfo,
    counterparty: &Pubkey,
    trade_id: u64,
    amount: u64,
) -> ProgramResult {
    // Validate escrow PDA
    validate_escrow_account(
        escrow_account,
        initializer.key,
        trade_id,
        program_id,
    )?;
    
    let (_, bump) = derive_escrow_pda(initializer.key, trade_id, program_id);
    
    msg!("Initializing escrow");
    msg!("Initializer: {}", initializer.key);
    msg!("Counterparty: {}", counterparty);
    msg!("Trade ID: {}", trade_id);
    msg!("Amount: {}", amount);
    msg!("Escrow PDA: {}", escrow_account.key);
    
    let escrow = Escrow {
        initializer: *initializer.key,
        counterparty: *counterparty,
        amount,
        trade_id,
        is_active: true,
        bump,
    };
    
    // Serialize and store...
    // Transfer tokens to escrow PDA...
    
    Ok(())
}

/// Example: Release escrow to counterparty
pub fn release_escrow(
    program_id: &Pubkey,
    escrow_account: &AccountInfo,
    initializer: &Pubkey,
    counterparty: &AccountInfo,
    trade_id: u64,
) -> ProgramResult {
    validate_escrow_account(escrow_account, initializer, trade_id, program_id)?;
    
    // Deserialize escrow
    // Verify counterparty matches
    // Verify escrow is active
    // Transfer tokens from escrow PDA to counterparty
    // Mark escrow as inactive
    
    msg!("Releasing escrow {} to {}", trade_id, counterparty.key);
    
    Ok(())
}

/// Example: Cancel escrow (initializer only, if still active)
pub fn cancel_escrow(
    program_id: &Pubkey,
    escrow_account: &AccountInfo,
    initializer: &AccountInfo,
    trade_id: u64,
) -> ProgramResult {
    validate_escrow_account(escrow_account, initializer.key, trade_id, program_id)?;
    
    // Deserialize escrow
    // Verify initializer signed
    // Verify escrow is active
    // Return tokens to initializer
    
    msg!("Cancelling escrow {}", trade_id);
    
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[test]
    fn test_escrow_derivation() {
        let program_id = Pubkey::new_unique();
        let initializer = Pubkey::new_unique();
        let trade_id: u64 = 42;
        
        let (pda, bump) = derive_escrow_pda(&initializer, trade_id, &program_id);
        
        // Verify deterministic
        let (pda2, bump2) = derive_escrow_pda(&initializer, trade_id, &program_id);
        assert_eq!(pda, pda2);
        assert_eq!(bump, bump2);
        
        // Verify off curve
        assert!(!pda.is_on_curve());
    }
    
    #[test]
    fn test_different_trade_ids_different_escrows() {
        let program_id = Pubkey::new_unique();
        let initializer = Pubkey::new_unique();
        
        let (escrow1, _) = derive_escrow_pda(&initializer, 1, &program_id);
        let (escrow2, _) = derive_escrow_pda(&initializer, 2, &program_id);
        
        assert_ne!(escrow1, escrow2);
    }
    
    #[test]
    fn test_same_trade_id_different_users() {
        let program_id = Pubkey::new_unique();
        let user1 = Pubkey::new_unique();
        let user2 = Pubkey::new_unique();
        
        let (escrow1, _) = derive_escrow_pda(&user1, 1, &program_id);
        let (escrow2, _) = derive_escrow_pda(&user2, 1, &program_id);
        
        // Same trade_id, different users = different PDAs
        assert_ne!(escrow1, escrow2);
    }
}
