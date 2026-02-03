//! # Program Configuration Pattern
//! 
//! This example demonstrates a singleton PDA for storing global program configuration.
//! Only one config account exists per program deployment.

use solana_program::{
    account_info::AccountInfo,
    entrypoint::ProgramResult,
    msg,
    program_error::ProgramError,
    pubkey::Pubkey,
};

/// Configuration account data structure
#[derive(Debug, Clone)]
pub struct ProgramConfig {
    /// Admin authority
    pub admin: Pubkey,
    /// Fee percentage (basis points)
    pub fee_bps: u16,
    /// Whether deposits are paused
    pub paused: bool,
    /// Bump seed for PDA verification
    pub bump: u8,
}

impl ProgramConfig {
    pub const SEED_PREFIX: &'static [u8] = b"config";
    pub const ACCOUNT_SIZE: usize = 32 + 2 + 1 + 1; // admin + fee_bps + paused + bump
}

/// Derives the program config PDA
/// 
/// This creates a singleton - only one config per program
pub fn derive_config_pda(program_id: &Pubkey) -> (Pubkey, u8) {
    let seeds = &[ProgramConfig::SEED_PREFIX];
    Pubkey::find_program_address(seeds, program_id)
}

/// Validates that the provided account is the correct config PDA
pub fn validate_config_account(
    config_account: &AccountInfo,
    program_id: &Pubkey,
) -> ProgramResult {
    let (expected_pda, _) = derive_config_pda(program_id);
    
    if config_account.key != &expected_pda {
        msg!("Invalid config account: expected {}", expected_pda);
        return Err(ProgramError::InvalidSeeds);
    }
    
    if config_account.owner != program_id {
        msg!("Config account not owned by program");
        return Err(ProgramError::IncorrectProgramId);
    }
    
    Ok(())
}

/// Example: Initialize program config
pub fn initialize_config(
    program_id: &Pubkey,
    config_account: &AccountInfo,
    admin: &Pubkey,
) -> ProgramResult {
    // Validate the account is the correct PDA
    validate_config_account(config_account, program_id)?;
    
    let (_, bump) = derive_config_pda(program_id);
    
    let config = ProgramConfig {
        admin: *admin,
        fee_bps: 100, // 1%
        paused: false,
        bump,
    };
    
    msg!("Initializing program config with admin: {}", admin);
    msg!("Fee: {} bps", config.fee_bps);
    msg!("Bump: {}", bump);
    
    // Serialize and store config data...
    
    Ok(())
}

/// Example: Update fees (admin only)
pub fn update_fees(
    program_id: &Pubkey,
    config_account: &AccountInfo,
    admin_signer: &AccountInfo,
    new_fee_bps: u16,
) -> ProgramResult {
    // Validate config account
    validate_config_account(config_account, program_id)?;
    
    // Deserialize config
    // let config: ProgramConfig = /* deserialize */;
    
    // Verify admin
    // if config.admin != *admin_signer.key {
    //     return Err(ProgramError::MissingRequiredSignature);
    // }
    
    msg!("Updating fee from {} to {} bps", 100, new_fee_bps);
    
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[test]
    fn test_config_derivation() {
        let program_id = Pubkey::new_unique();
        
        let (pda1, bump1) = derive_config_pda(&program_id);
        let (pda2, bump2) = derive_config_pda(&program_id);
        
        // Should always be the same
        assert_eq!(pda1, pda2);
        assert_eq!(bump1, bump2);
        
        // Should be off curve
        assert!(!pda1.is_on_curve());
    }
    
    #[test]
    fn test_different_programs_different_configs() {
        let program1 = Pubkey::new_unique();
        let program2 = Pubkey::new_unique();
        
        let (config1, _) = derive_config_pda(&program1);
        let (config2, _) = derive_config_pda(&program2);
        
        assert_ne!(config1, config2);
    }
}
