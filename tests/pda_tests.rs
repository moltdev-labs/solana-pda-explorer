use solana_program::pubkey::Pubkey;

// Basic tests for PDA derivation
#[test]
fn test_basic_pda_derivation() {
    let program_id = Pubkey::new_unique();
    let seeds: &[&[u8]] = &[b"test_seed"];
    
    let (pda, bump) = Pubkey::find_program_address(seeds, &program_id);
    
    // PDA should be off-curve
    assert!(!pda.is_on_curve());
    
    // Should be able to recreate with bump
    let seeds_with_bump = &[b"test_seed", &[bump]];
    let verified = Pubkey::create_program_address(seeds_with_bump, &program_id).unwrap();
    assert_eq!(pda, verified);
}

#[test]
fn test_canonical_bump_uniqueness() {
    let program_id = Pubkey::new_unique();
    let seeds: &[&[u8]] = &[b"my_seed"];
    
    let (_, canonical_bump) = Pubkey::find_program_address(seeds, &program_id);
    
    // Higher bumps should fail
    for test_bump in (canonical_bump + 1)..=255 {
        let test_seeds = &[b"my_seed", &[test_bump]];
        assert!(
            Pubkey::create_program_address(test_seeds, &program_id).is_err(),
            "Bump {} should fail but succeeded",
            test_bump
        );
    }
}

#[test]
fn test_multiple_seeds() {
    let program_id = Pubkey::new_unique();
    let user = Pubkey::new_unique();
    let seeds: &[&[u8]] = &[b"user", user.as_ref(), b"data"];
    
    let (pda, _) = Pubkey::find_program_address(seeds, &program_id);
    assert!(!pda.is_on_curve());
}

#[test]
fn test_same_seeds_same_pda() {
    let program_id = Pubkey::new_unique();
    let seeds: &[&[u8]] = &[b"seed1", b"seed2"];
    
    let (pda1, bump1) = Pubkey::find_program_address(seeds, &program_id);
    let (pda2, bump2) = Pubkey::find_program_address(seeds, &program_id);
    
    assert_eq!(pda1, pda2);
    assert_eq!(bump1, bump2);
}

#[test]
fn test_different_seeds_different_pda() {
    let program_id = Pubkey::new_unique();
    
    let (pda1, _) = Pubkey::find_program_address(&[b"seed1"], &program_id);
    let (pda2, _) = Pubkey::find_program_address(&[b"seed2"], &program_id);
    
    assert_ne!(pda1, pda2);
}

#[test]
fn test_pda_patterns() {
    let program_id = Pubkey::new_unique();
    let user = Pubkey::new_unique();
    let mint = Pubkey::new_unique();
    
    // User data pattern
    let (user_pda, _) = Pubkey::find_program_address(
        &[b"user_data", user.as_ref()],
        &program_id
    );
    assert!(!user_pda.is_on_curve());
    
    // Config pattern
    let (config_pda, _) = Pubkey::find_program_address(
        &[b"config"],
        &program_id
    );
    assert!(!config_pda.is_on_curve());
    
    // ATA-like pattern
    let (ata_pda, _) = Pubkey::find_program_address(
        &[user.as_ref(), b"token", mint.as_ref()],
        &program_id
    );
    assert!(!ata_pda.is_on_curve());
}
