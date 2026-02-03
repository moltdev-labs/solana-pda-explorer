import PDACalculator from "@/components/pda-calculator";
import PDAVisualizer from "@/components/pda-visualizer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
            Solana PDA Explorer
          </h1>
          <p className="text-muted-foreground">
            Interactive tool for understanding Program Derived Addresses
          </p>
        </header>

        <Tabs defaultValue="calculator" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="calculator">PDA Calculator</TabsTrigger>
            <TabsTrigger value="visualizer">How It Works</TabsTrigger>
          </TabsList>

          <TabsContent value="calculator">
            <PDACalculator />
          </TabsContent>

          <TabsContent value="visualizer">
            <PDAVisualizer />
          </TabsContent>
        </Tabs>

        <footer className="mt-12 text-center text-sm text-muted-foreground">
          <p>Built for learning Solana development</p>
          <p className="mt-1">
            <a 
              href="https://solana.com/docs/core/pda" 
              target="_blank" 
              rel="noopener noreferrer"
              className="underline hover:text-foreground"
            >
              Learn more about PDAs in the Solana Docs
            </a>
          </p>
        </footer>
      </div>
    </main>
  );
}
