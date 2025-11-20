import { useState, useEffect } from "react";
import { useSearch } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ChevronRight, 
  Check, 
  Briefcase, 
  Code, 
  Megaphone, 
  Building2, 
  GraduationCap, 
  ArrowLeft,
  Search,
  LayoutGrid
} from "lucide-react";
import { productHierarchy, Category } from "@/lib/products";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const icons: Record<string, any> = {
  Briefcase,
  Code,
  Megaphone,
  Building2,
  GraduationCap
};

export default function ProductSelector() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const dealId = params.get("dealId") || "DEMO-DEAL-123";

  // Navigation State
  const [level1, setLevel1] = useState<Category | null>(null);
  const [level2, setLevel2] = useState<Category | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Flattened items for search
  const allProducts = productHierarchy.flatMap(l1 => 
    l1.children?.flatMap(l2 => 
      l2.items?.map(item => ({
        item,
        path: [l1, l2]
      })) || []
    ) || []
  );

  const filteredProducts = searchTerm.length > 1 
    ? allProducts.filter(p => p.item.toLowerCase().includes(searchTerm.toLowerCase()))
    : [];

  const handleReset = () => {
    setLevel1(null);
    setLevel2(null);
    setSelectedProduct(null);
    setSearchTerm("");
  };

  const handleSave = () => {
    // In a real app, this would send data to HubSpot
    console.log("Saving to HubSpot:", {
      dealId,
      category: level1?.label,
      subcategory: level2?.label,
      product: selectedProduct
    });
    
    // Simulate success UI
    alert(`Gespeichert für Deal ${dealId}:\n${selectedProduct}`);
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/10">
      <div className="max-w-3xl mx-auto p-4 md:p-6 lg:p-8">
        
        {/* Header / Context */}
        <header className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Produktwunsch erfassen</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Deal ID: <span className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">{dealId}</span>
            </p>
          </div>
          {(level1 || searchTerm) && (
            <Button variant="ghost" size="sm" onClick={handleReset} className="text-muted-foreground hover:text-foreground">
              Zurücksetzen
            </Button>
          )}
        </header>

        {/* Search Bar */}
        <div className="relative mb-8 group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input 
            placeholder="Suche nach Kursen oder Themen..." 
            className="pl-10 h-12 bg-muted/30 border-transparent focus:bg-background focus:border-primary/20 hover:bg-muted/50 transition-all shadow-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Main Content Area */}
        <div className="relative min-h-[400px]">
          <AnimatePresence mode="wait">
            
            {/* VIEW: Search Results */}
            {searchTerm.length > 1 ? (
              <motion.div 
                key="search"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-2"
              >
                <h3 className="text-sm font-medium text-muted-foreground mb-4">Suchergebnisse</h3>
                {filteredProducts.length > 0 ? (
                  <div className="grid gap-2">
                    {filteredProducts.map((res, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setLevel1(res.path[0]);
                          setLevel2(res.path[1]);
                          setSelectedProduct(res.item);
                          setSearchTerm("");
                        }}
                        className="flex items-center justify-between w-full p-4 rounded-lg border bg-card hover:border-primary/50 hover:shadow-sm transition-all text-left group"
                      >
                        <div>
                          <div className="font-medium group-hover:text-primary transition-colors">{res.item}</div>
                          <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                            {res.path[0].label} <ChevronRight className="h-3 w-3" /> {res.path[1].label}
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    Keine Ergebnisse gefunden.
                  </div>
                )}
              </motion.div>
            ) : 
            
            /* VIEW: Level 1 Categories */
            !level1 ? (
              <motion.div 
                key="level1"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="grid grid-cols-1 sm:grid-cols-2 gap-4"
              >
                {productHierarchy.map((cat) => {
                  const Icon = cat.icon ? icons[cat.icon] : LayoutGrid;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setLevel1(cat)}
                      className="flex flex-col items-start p-6 rounded-xl border bg-card hover:border-primary/40 hover:shadow-md transition-all text-left group h-full"
                    >
                      <div className="p-3 rounded-lg bg-primary/5 text-primary mb-4 group-hover:bg-primary/10 transition-colors">
                        <Icon className="h-6 w-6" />
                      </div>
                      <h3 className="font-semibold text-lg mb-1 group-hover:text-primary transition-colors">{cat.label}</h3>
                      <p className="text-sm text-muted-foreground">
                        {cat.children?.length || 0} Bereiche
                      </p>
                    </button>
                  );
                })}
              </motion.div>
            ) :

            /* VIEW: Level 2 Sub-Categories */
            !level2 ? (
              <motion.div 
                key="level2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <button 
                  onClick={() => setLevel1(null)}
                  className="flex items-center text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
                >
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  Zurück zur Übersicht
                </button>

                <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                  <span className="text-muted-foreground font-normal">{level1.label}</span>
                  <span className="text-muted-foreground">/</span>
                  <span>Bereich wählen</span>
                </h2>

                <div className="grid gap-3">
                  {level1.children?.map((sub) => (
                    <button
                      key={sub.id}
                      onClick={() => setLevel2(sub)}
                      className="flex items-center justify-between w-full p-5 rounded-xl border bg-card hover:border-primary/40 hover:shadow-sm transition-all text-left group"
                    >
                      <div>
                        <div className="font-medium text-lg group-hover:text-primary transition-colors">{sub.label}</div>
                        <div className="text-sm text-muted-foreground mt-1">
                          {sub.items?.length || 0} Kurse verfügbar
                        </div>
                      </div>
                      <div className="h-8 w-8 rounded-full bg-muted/50 flex items-center justify-center group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                        <ChevronRight className="h-4 w-4" />
                      </div>
                    </button>
                  ))}
                </div>
              </motion.div>
            ) :

            /* VIEW: Level 3 Items */
            (
              <motion.div 
                key="level3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                 <button 
                  onClick={() => {
                    setLevel2(null);
                    setSelectedProduct(null);
                  }}
                  className="flex items-center text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
                >
                  <ArrowLeft className="h-4 w-4 mr-1" />
                  Zurück zu {level1.label}
                </button>

                <h2 className="text-xl font-semibold mb-6 flex items-center gap-2 flex-wrap">
                  <span className="text-muted-foreground font-normal">{level2.label}</span>
                  <span className="text-muted-foreground">/</span>
                  <span>Kurs wählen</span>
                </h2>

                <ScrollArea className="h-[50vh] pr-4">
                  <div className="grid gap-2 pb-20">
                    {level2.items?.map((item) => {
                      const isSelected = selectedProduct === item;
                      return (
                        <button
                          key={item}
                          onClick={() => setSelectedProduct(item)}
                          className={`
                            relative flex items-center w-full p-4 rounded-lg border transition-all text-left
                            ${isSelected 
                              ? "border-primary bg-primary/5 ring-1 ring-primary/20 z-10" 
                              : "border-border bg-card hover:border-primary/30 hover:bg-muted/30"
                            }
                          `}
                        >
                          <div className={`
                            mr-4 flex-shrink-0 h-5 w-5 rounded-full border flex items-center justify-center
                            ${isSelected ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/30"}
                          `}>
                            {isSelected && <Check className="h-3 w-3" />}
                          </div>
                          <span className={`text-sm sm:text-base ${isSelected ? "font-medium text-primary" : "text-foreground"}`}>
                            {item}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </ScrollArea>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Action Bar */}
        <AnimatePresence>
          {selectedProduct && (
            <motion.div 
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="fixed bottom-6 left-0 right-0 px-4 md:px-6 flex justify-center pointer-events-none"
            >
              <div className="bg-foreground text-background rounded-2xl shadow-2xl p-4 w-full max-w-2xl flex items-center justify-between pointer-events-auto">
                <div className="pl-2">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground/80 font-semibold">Ausgewählt</div>
                  <div className="font-medium line-clamp-1 mr-4">{selectedProduct}</div>
                </div>
                <Button onClick={handleSave} size="lg" className="rounded-xl px-8 font-semibold shadow-none cursor-pointer">
                  Bestätigen
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
