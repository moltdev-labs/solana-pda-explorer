import { useState, useCallback } from 'react'
import { PublicKey } from '@solana/web3.js'
import './App.css'

interface SeedInput {
  id: string;
  type: 'string' | 'pubkey' | 'bytes';
  value: string;
}

interface DerivationStep {
  bump: number;
  pda: string;
  valid: boolean;
  isCanonical: boolean;
}

function App() {
  const [programId, setProgramId] = useState('11111111111111111111111111111111');
  const [seeds, setSeeds] = useState<SeedInput[]>([
    { id: '1', type: 'string', value: 'user_data' }
  ]);
  const [result, setResult] = useState<{
    pda: string;
    bump: number;
    steps: DerivationStep[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'calculator' | 'visualizer' | 'patterns'>('calculator');
  const [vizStep, setVizStep] = useState(0);

  const addSeed = () => {
    setSeeds([...seeds, { id: Date.now().toString(), type: 'string', value: '' }]);
  };

  const removeSeed = (id: string) => {
    setSeeds(seeds.filter(s => s.id !== id));
  };

  const updateSeed = (id: string, field: keyof SeedInput, value: string) => {
    setSeeds(seeds.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const derivePDA = useCallback(() => {
    setError(null);
    setResult(null);

    try {
      let programPubkey: PublicKey;
      try {
        programPubkey = new PublicKey(programId);
      } catch {
        throw new Error('Invalid Program ID');
      }

      const seedBuffers: Buffer[] = [];
      for (const seed of seeds) {
        if (!seed.value.trim()) continue;
        
        if (seed.type === 'string') {
          seedBuffers.push(Buffer.from(seed.value));
        } else if (seed.type === 'pubkey') {
          try {
            seedBuffers.push(new PublicKey(seed.value).toBuffer());
          } catch {
            throw new Error(`Invalid pubkey in seed: ${seed.value}`);
          }
        } else if (seed.type === 'bytes') {
          try {
            const hex = seed.value.replace(/^0x/, '');
            seedBuffers.push(Buffer.from(hex, 'hex'));
          } catch {
            throw new Error(`Invalid bytes in seed: ${seed.value}`);
          }
        }
      }

      const steps: DerivationStep[] = [];
      let canonicalFound = false;
      
      for (let bump = 255; bump >= 0; bump--) {
        try {
          const seedsWithBump = [...seedBuffers, Buffer.from([bump])];
          const pda = PublicKey.createProgramAddressSync(
            seedsWithBump,
            programPubkey
          );
          
          const isCanonical = !canonicalFound;
          if (isCanonical) canonicalFound = true;
          
          steps.push({
            bump,
            pda: pda.toBase58(),
            valid: true,
            isCanonical
          });
        } catch {
          steps.push({
            bump,
            pda: 'On-curve (invalid)',
            valid: false,
            isCanonical: false
          });
        }
      }

      const canonicalStep = steps.find(s => s.isCanonical);
      if (!canonicalStep) {
        throw new Error('No valid PDA found with any bump');
      }

      setResult({
        pda: canonicalStep.pda,
        bump: canonicalStep.bump,
        steps: steps.slice(0, 20)
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    }
  }, [programId, seeds]);

  const vizSteps = [
    {
      title: 'Starting Point',
      description: 'We begin with seeds and a program ID that we want to create a PDA from.',
    },
    {
      title: 'Adding the Bump',
      description: 'We start with bump = 255 and work our way down until we find a valid off-curve address.',
    },
    {
      title: 'SHA256 Hashing',
      description: 'We compute SHA256(seeds + bump + program_id) to generate a potential address.',
    },
    {
      title: 'Curve Check',
      description: 'We check if the address is on the Ed25519 curve. PDAs must be OFF the curve.',
    },
    {
      title: 'Canonical Bump Found',
      description: 'The first valid bump we find (starting from 255) is called the canonical bump.',
    }
  ];

  const patterns = [
    { name: 'User Data', seeds: 'seeds = ["user_data", user_pubkey.as_ref()]', description: 'Store per-user data' },
    { name: 'Program Config', seeds: 'seeds = ["config"]', description: 'Singleton configuration account' },
    { name: 'Associated Token', seeds: 'seeds = [wallet.as_ref(), token_program.as_ref(), mint.as_ref()]', description: 'Token account for a wallet/mint pair' },
    { name: 'Escrow', seeds: 'seeds = ["escrow", initializer.as_ref(), trade_id.as_ref()]', description: 'Escrow for trades' },
    { name: 'Mint Authority', seeds: 'seeds = ["mint_authority", mint.as_ref()]', description: 'PDA that can mint tokens' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(to bottom, #fafafa, #f0f0f0)' }}>
      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '32px 16px' }}>
        <header style={{ textAlign: 'center', marginBottom: '32px' }}>
          <h1 style={{ 
            fontSize: '36px', 
            fontWeight: 'bold', 
            background: 'linear-gradient(to right, #9333ea, #2563eb)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '8px'
          }}>
            Solana PDA Explorer
          </h1>
          <p style={{ color: '#6b7280' }}>Interactive tool for understanding Program Derived Addresses</p>
        </header>

        <div style={{ 
          display: 'flex', 
          gap: '8px', 
          marginBottom: '24px', 
          background: '#e5e7eb', 
          padding: '4px', 
          borderRadius: '8px' 
        }}>
          {(['calculator', 'visualizer', 'patterns'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                flex: 1,
                padding: '8px 16px',
                borderRadius: '6px',
                border: 'none',
                background: activeTab === tab ? 'white' : 'transparent',
                fontWeight: activeTab === tab ? '600' : '400',
                cursor: 'pointer',
                textTransform: 'capitalize'
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'calculator' && (
          <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '600', marginBottom: '4px' }}>PDA Calculator</h2>
            <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '16px' }}>
              Derive Program Derived Addresses with visual step-by-step explanation
            </p>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '14px', fontWeight: '500', display: 'block', marginBottom: '8px' }}>
                Program ID
              </label>
              <input
                value={programId}
                onChange={(e) => setProgramId(e.target.value)}
                placeholder="Enter program ID"
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  fontSize: '14px'
                }}
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '14px', fontWeight: '500', display: 'block', marginBottom: '8px' }}>
                Seeds
              </label>
              {seeds.map((seed) => (
                <div key={seed.id} style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                  <select
                    value={seed.type}
                    onChange={(e) => updateSeed(seed.id, 'type', e.target.value)}
                    style={{ padding: '8px', borderRadius: '6px', border: '1px solid #d1d5db' }}
                  >
                    <option value="string">String</option>
                    <option value="pubkey">Pubkey</option>
                    <option value="bytes">Bytes</option>
                  </select>
                  <input
                    value={seed.value}
                    onChange={(e) => updateSeed(seed.id, 'value', e.target.value)}
                    placeholder={seed.type === 'string' ? 'Enter string...' : seed.type === 'pubkey' ? 'Enter pubkey...' : 'Enter hex...'}
                    style={{ flex: 1, padding: '8px 12px', borderRadius: '6px', border: '1px solid #d1d5db' }}
                  />
                  {seeds.length > 1 && (
                    <button onClick={() => removeSeed(seed.id)} style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', background: 'white' }}>
                      Remove
                    </button>
                  )}
                </div>
              ))}
              <button onClick={addSeed} style={{ width: '100%', padding: '8px', border: '1px dashed #d1d5db', borderRadius: '6px', background: 'white', cursor: 'pointer' }}>
                + Add Seed
              </button>
            </div>

            <button 
              onClick={derivePDA}
              style={{
                width: '100%',
                padding: '10px',
                background: '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                fontWeight: '500',
                cursor: 'pointer'
              }}
            >
              Derive PDA
            </button>

            {error && (
              <div style={{ marginTop: '16px', padding: '12px', background: '#fef2f2', color: '#dc2626', borderRadius: '6px' }}>
                ⚠️ {error}
              </div>
            )}

            {result && (
              <div style={{ marginTop: '16px', padding: '16px', background: '#f0fdf4', borderRadius: '8px', border: '1px solid #86efac' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#15803d', fontWeight: '600', marginBottom: '8px' }}>
                  ✅ PDA Found!
                </div>
                <div style={{ fontSize: '14px', fontFamily: 'monospace', marginBottom: '4px' }}>
                  Address: {result.pda}
                </div>
                <div style={{ fontSize: '14px' }}>
                  Canonical Bump: <strong>{result.bump}</strong>
                </div>
              </div>
            )}

            {result && (
              <div style={{ marginTop: '16px' }}>
                <h4 style={{ fontSize: '14px', fontWeight: '500', marginBottom: '8px' }}>Derivation Steps</h4>
                <div style={{ maxHeight: '256px', overflowY: 'auto' }}>
                  {result.steps.map((step) => (
                    <div
                      key={step.bump}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '8px',
                        borderRadius: '6px',
                        marginBottom: '4px',
                        background: step.isCanonical ? '#dcfce7' : step.valid ? '#eff6ff' : '#f3f4f6',
                        border: step.isCanonical ? '1px solid #86efac' : 'none'
                      }}
                    >
                      <span style={{ fontFamily: 'monospace', fontSize: '12px' }}>
                        Bump {step.bump}
                        {step.isCanonical && <span style={{ marginLeft: '8px', background: '#16a34a', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: '10px' }}>CANONICAL</span>}
                      </span>
                      <span style={{ fontSize: '12px', color: step.valid ? '#374151' : '#9ca3af' }}>
                        {step.pda.slice(0, 20)}...
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'visualizer' && (
          <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '600', marginBottom: '4px' }}>How PDA Derivation Works</h2>
            <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '24px' }}>
              Visual walkthrough of the Program Derived Address generation process
            </p>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
              {vizSteps.map((_, index) => (
                <div
                  key={index}
                  style={{
                    flex: 1,
                    height: '8px',
                    borderRadius: '4px',
                    background: index <= vizStep ? '#9333ea' : '#e5e7eb'
                  }}
                />
              ))}
            </div>

            <div style={{ minHeight: '200px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px' }}>{vizSteps[vizStep].title}</h3>
              <p style={{ color: '#6b7280', marginBottom: '24px' }}>{vizSteps[vizStep].description}</p>

              <div style={{ 
                padding: '24px', 
                background: '#f9fafb', 
                borderRadius: '8px',
                textAlign: 'center'
              }}>
                {vizStep === 0 && (
                  <div>
                    <div style={{ padding: '16px', background: '#dbeafe', borderRadius: '8px', marginBottom: '16px' }}>
                      Seeds: ["user_data", user_pubkey]
                    </div>
                    <div style={{ padding: '16px', background: '#f3e8ff', borderRadius: '8px' }}>
                      Program ID: YourProgram...
                    </div>
                  </div>
                )}
                {vizStep === 1 && (
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', alignItems: 'center' }}>
                    <div style={{ padding: '16px', background: '#f3f4f6', borderRadius: '8px' }}>
                      <div style={{ fontSize: '24px', fontWeight: 'bold' }}>255</div>
                      <div style={{ fontSize: '12px', color: '#6b7280' }}>Start</div>
                    </div>
                    <span>→</span>
                    <div style={{ padding: '16px', background: '#f3f4f6', borderRadius: '8px', opacity: 0.5 }}>
                      <div style={{ fontSize: '24px', fontWeight: 'bold' }}>254</div>
                    </div>
                    <span>...</span>
                    <div style={{ padding: '16px', background: '#f3f4f6', borderRadius: '8px', opacity: 0.5 }}>
                      <div style={{ fontSize: '24px', fontWeight: 'bold' }}>0</div>
                    </div>
                  </div>
                )}
                {vizStep === 2 && (
                  <div>
                    <div style={{ padding: '16px', background: '#fef3c7', borderRadius: '8px', marginBottom: '16px' }}>
                      SHA256 Hash
                    </div>
                    <span style={{ fontSize: '24px' }}>↓</span>
                    <div style={{ padding: '16px', background: '#f3f4f6', borderRadius: '8px', marginTop: '16px' }}>
                      7x8v...9Kj2 (potential address)
                    </div>
                  </div>
                )}
                {vizStep === 3 && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div style={{ padding: '16px', background: '#fef2f2', borderRadius: '8px' }}>
                      <div style={{ fontSize: '24px', marginBottom: '8px' }}>❌</div>
                      <div style={{ fontWeight: '600', color: '#dc2626' }}>On Curve</div>
                      <div style={{ fontSize: '12px', color: '#6b7280' }}>Has private key</div>
                    </div>
                    <div style={{ padding: '16px', background: '#f0fdf4', borderRadius: '8px' }}>
                      <div style={{ fontSize: '24px', marginBottom: '8px' }}>✅</div>
                      <div style={{ fontWeight: '600', color: '#16a34a' }}>Off Curve</div>
                      <div style={{ fontSize: '12px', color: '#6b7280' }}>Valid PDA!</div>
                    </div>
                  </div>
                )}
                {vizStep === 4 && (
                  <div style={{ padding: '24px', background: '#f0fdf4', borderRadius: '8px', border: '2px solid #86efac' }}>
                    <div style={{ fontSize: '24px', marginBottom: '16px' }}>#️⃣ PDA Generated!</div>
                    <div style={{ fontFamily: 'monospace', fontSize: '14px', background: 'white', padding: '8px', borderRadius: '6px', marginBottom: '8px' }}>
                      Address: 3xKj...9mP2
                    </div>
                    <div style={{ fontFamily: 'monospace', fontSize: '14px', background: 'white', padding: '8px', borderRadius: '6px' }}>
                      Canonical Bump: 254
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid #e5e7eb' }}>
              <button
                onClick={() => setVizStep(Math.max(0, vizStep - 1))}
                disabled={vizStep === 0}
                style={{
                  padding: '8px 16px',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  background: 'white',
                  cursor: vizStep === 0 ? 'not-allowed' : 'pointer',
                  opacity: vizStep === 0 ? 0.5 : 1
                }}
              >
                Previous
              </button>
              <span style={{ color: '#6b7280', fontSize: '14px' }}>
                Step {vizStep + 1} of {vizSteps.length}
              </span>
              <button
                onClick={() => setVizStep(Math.min(vizSteps.length - 1, vizStep + 1))}
                disabled={vizStep === vizSteps.length - 1}
                style={{
                  padding: '8px 16px',
                  background: '#2563eb',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: vizStep === vizSteps.length - 1 ? 'not-allowed' : 'pointer',
                  opacity: vizStep === vizSteps.length - 1 ? 0.5 : 1
                }}
              >
                Next
              </button>
            </div>
          </div>
        )}

        {activeTab === 'patterns' && (
          <div style={{ background: 'white', borderRadius: '12px', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '600', marginBottom: '4px' }}>Common PDA Patterns</h2>
            <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '16px' }}>
              Popular seed patterns used in Solana programs
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {patterns.map((pattern) => (
                <div key={pattern.name} style={{ padding: '16px', background: '#f9fafb', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontWeight: '600' }}>{pattern.name}</span>
                    <span style={{ fontSize: '12px', color: '#6b7280' }}>{pattern.description}</span>
                  </div>
                  <code style={{ fontSize: '12px', color: '#2563eb', background: '#eff6ff', padding: '4px 8px', borderRadius: '4px' }}>
                    {pattern.seeds}
                  </code>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '24px', padding: '16px', background: '#fef3c7', borderRadius: '8px' }}>
              <h4 style={{ fontWeight: '600', marginBottom: '8px' }}>⚠️ Security Tips</h4>
              <ul style={{ fontSize: '14px', color: '#6b7280', paddingLeft: '20px' }}>
                <li>Always use the canonical bump</li>
                <li>Validate all seeds in your program</li>
                <li>Use domain prefixes to prevent collisions</li>
                <li>Verify account ownership</li>
              </ul>
            </div>
          </div>
        )}

        <footer style={{ marginTop: '48px', textAlign: 'center', fontSize: '14px', color: '#6b7280' }}>
          <p>Built for learning Solana development</p>
          <p style={{ marginTop: '4px' }}>
            <a href="https://solana.com/docs/core/pda" target="_blank" rel="noopener noreferrer" style={{ color: '#2563eb' }}>
              Learn more about PDAs in the Solana Docs →
            </a>
          </p>
        </footer>
      </div>
    </div>
  )
}

export default App
