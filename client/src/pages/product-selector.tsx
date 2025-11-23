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
  LayoutGrid,
  X,
  MessageSquarePlus,
  Wand2,
  Loader2,
  Save,
  Trash2,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { productHierarchy, Category } from "@/lib/products";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const icons: Record<string, any> = {
  Briefcase,
  Code,
  Megaphone,
  Building2,
  GraduationCap,
  LayoutGrid
};

export default function ProductSelector() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const contactId = params.get("contactId") || "DEMO-CONTACT-123";

  // Navigation State
  const [level1, setLevel1] = useState<Category | null>(null);
  const [level2, setLevel2] = useState<Category | null>(null);
  
  // Selection State (Multi-select)
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  
  // Custom Request State
  const [isCustomRequestOpen, setIsCustomRequestOpen] = useState(false);
  const [customRequestText, setCustomRequestText] = useState("");
  const [isCategorizing, setIsCategorizing] = useState(false);
  const [categorizedResult, setCategorizedResult] = useState<{
    userInput: string;
    proposedName: string;
    category: string;
    subcategory: string;
  } | null>(null);
  
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [isSelectionExpanded, setIsSelectionExpanded] = useState(false);
  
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

  // Load existing contact data on mount
  useEffect(() => {
    const loadContactData = async () => {
      if (!contactId || contactId === "DEMO-CONTACT-123") {
        setIsLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/load-contact/${contactId}`);
        
        if (!response.ok) {
          if (response.status === 404) {
            console.error(`Contact ${contactId} nicht in HubSpot gefunden`);
            alert(`⚠️ Contact ID nicht gefunden!\n\nDie Contact ID "${contactId}" existiert nicht in HubSpot.\n\nBitte verwenden Sie eine gültige HubSpot Contact ID in der URL:\n?contactId=IHRE-CONTACT-ID`);
            setIsLoading(false);
            return;
          }
          throw new Error("Failed to load contact");
        }

        const data = await response.json();
        
        // Parse kategorie_3 (product names separated by newlines)
        const productNames = data.produkt_wunsch_kategorie_3
          ? data.produkt_wunsch_kategorie_3.split("\n").map((p: string) => p.trim()).filter(Boolean)
          : [];

        // Separate standard products from custom requests
        const standardProducts: string[] = [];
        const customProducts: string[] = [];

        productNames.forEach((productName: string) => {
          // Check if this is a custom request (starts with "Sonderwunsch:")
          if (productName.startsWith("Sonderwunsch:")) {
            customProducts.push(productName);
          } else {
            // Check if product exists in hierarchy
            const exists = allProducts.some(p => p.item === productName);
            if (exists) {
              standardProducts.push(productName);
            } else {
              // Treat as custom if not found in hierarchy
              customProducts.push(productName);
            }
          }
        });

        setSelectedProducts(standardProducts);

        // Handle custom request if exists (for now, we'll just take the first one)
        // In the future, we might want to support multiple custom requests
        if (customProducts.length > 0) {
          const firstCustom = customProducts[0];
          // Try to parse the custom request format
          const match = firstCustom.match(/^Sonderwunsch:\s*(.+?)\s*\((.+?)\s*>\s*(.+?)\)$/);
          if (match) {
            setCategorizedResult({
              userInput: match[1], // Use proposedName as userInput when loading from HubSpot
              proposedName: match[1],
              category: match[2],
              subcategory: match[3]
            });
          } else {
            // Fallback: treat the whole thing as the product name
            const cleanName = firstCustom.replace("Sonderwunsch:", "").trim();
            setCategorizedResult({
              userInput: cleanName,
              proposedName: cleanName,
              category: "Spezialisierungen",
              subcategory: "Sonstiges"
            });
          }
        }

        console.log("Loaded existing selections:", { standardProducts, customProducts });
      } catch (error) {
        console.error("Error loading contact data:", error);
        // Continue without pre-loaded data
      } finally {
        setIsLoading(false);
      }
    };

    loadContactData();
  }, [contactId]);

  const toggleProduct = (product: string) => {
    setSelectedProducts(prev => 
      prev.includes(product) 
        ? prev.filter(p => p !== product)
        : [...prev, product]
    );
  };

  const removeProduct = (product: string) => {
    setSelectedProducts(prev => prev.filter(p => p !== product));
  };

  const handleReset = () => {
    setLevel1(null);
    setLevel2(null);
    setSelectedProducts([]);
    setCustomRequestText("");
    setCategorizedResult(null);
    setSearchTerm("");
  };

  const handleCategorize = async () => {
    if (!customRequestText.trim()) return;
    
    setIsCategorizing(true);
    
    try {
      const response = await fetch("/api/categorize", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          requestText: customRequestText,
          categories: productHierarchy
        })
      });

      if (!response.ok) {
        throw new Error("Failed to categorize");
      }

      const result = await response.json();
      setCategorizedResult({
        userInput: customRequestText,
        ...result
      });
    } catch (error) {
      console.error("Categorization error:", error);
      alert("Fehler bei der Kategorisierung. Bitte versuchen Sie es erneut.");
    } finally {
      setIsCategorizing(false);
    }
  };

  const handleSaveCustomRequest = () => {
    if (categorizedResult) {
      setIsCustomRequestOpen(false);
    }
  };

  const handleSave = async () => {
    // Extract categories from selected products
    const categoriesSet1 = new Set<string>();
    const categoriesSet2 = new Set<string>();
    const allProductTexts: string[] = [];

    // Process standard selections
    selectedProducts.forEach(productName => {
      const productData = allProducts.find(p => p.item === productName);
      if (productData) {
        categoriesSet1.add(productData.path[0].label);
        categoriesSet2.add(productData.path[1].label);
        allProductTexts.push(productName);
      }
    });

    // Process custom request if exists
    if (categorizedResult) {
      categoriesSet1.add(categorizedResult.category);
      categoriesSet2.add(categorizedResult.subcategory);
      // Save custom request with special format for loading later
      allProductTexts.push(`Sonderwunsch: ${categorizedResult.proposedName} (${categorizedResult.category} > ${categorizedResult.subcategory})`);
    }

    // Prepare data for HubSpot and database
    const saveData = {
      contactId,
      produkt_wunsch_kategorie_1: Array.from(categoriesSet1).join("; "),
      produkt_wunsch_kategorie_2: Array.from(categoriesSet2).join("; "),
      produkt_wunsch_kategorie_3: allProductTexts.join("\n"),
      selectedProducts,
      customRequests: categorizedResult ? [{
        userInput: categorizedResult.userInput,
        proposedName: categorizedResult.proposedName,
        category: categorizedResult.category,
        subcategory: categorizedResult.subcategory
      }] : []
    };

    console.log("Saving to HubSpot and database:", saveData);

    try {
      const response = await fetch("/api/save-to-hubspot", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(saveData)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        
        if (response.status === 404) {
          alert(`⚠️ Contact ID nicht gefunden!\n\nDie Contact ID "${contactId}" existiert nicht in HubSpot.\n\nBitte verwenden Sie eine gültige HubSpot Contact ID.`);
          return;
        }
        
        throw new Error(errorData.message || "Failed to save to HubSpot");
      }

      const result = await response.json();
      
      // Show success dialog
      setShowSuccessDialog(true);
      
      // Send postMessage to parent (HubSpot Custom App) to close iframe
      window.parent.postMessage(
        {
          type: 'CUSTOM_APP_DONE',
          data: {
            status: 'completed',
            contactId: contactId,
            savedData: saveData
          }
        },
        '*'
      );
    } catch (error) {
      console.error("Save error:", error);
      alert("Fehler beim Speichern. Bitte versuchen Sie es erneut.");
    }
  };

  const hasSelection = selectedProducts.length > 0 || !!categorizedResult;

  // Get subcategories for current selected main category in dialog
  const currentDialogCategory = categorizedResult 
    ? productHierarchy.find(c => c.label === categorizedResult.category) 
    : null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/10 pb-32 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Lade bestehende Auswahl...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/10 pb-64">
      <div className="max-w-3xl mx-auto p-4 md:p-6 lg:p-8">
        
        {/* Search Bar */}
        <div className="relative mb-8 group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input 
            placeholder="Suche nach Kursen oder Themen..." 
            className="pl-10 h-12 bg-white dark:bg-zinc-900 border-border focus:border-primary/20 hover:shadow-sm transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Custom Request Button (Always visible at top level or search) */}
        {(!level1 && !searchTerm) && (
          <div className="mb-6">
             <Dialog open={isCustomRequestOpen} onOpenChange={(open) => {
               if (!open && !categorizedResult) setCustomRequestText(""); // Clear if closed without saving
               setIsCustomRequestOpen(open);
             }}>
              <DialogTrigger asChild>
                <button className="w-full flex items-center justify-between p-4 rounded-xl border border-dashed border-border bg-white dark:bg-zinc-900 hover:border-primary/50 hover:shadow-sm transition-all group text-left">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                      <MessageSquarePlus className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-medium">Nichts passendes gefunden?</div>
                      <div className="text-sm text-muted-foreground">Freitextwunsch erfassen</div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                </button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px] bg-white dark:bg-zinc-950 z-50 border shadow-xl">
                <DialogHeader>
                  <DialogTitle>Individueller Produktwunsch</DialogTitle>
                </DialogHeader>
                
                <div className="py-4 space-y-6">
                  {/* Step 1: Input */}
                  <div className="space-y-2">
                    <Label htmlFor="request-text">Was wird gewünscht?</Label>
                    <Textarea 
                      id="request-text"
                      placeholder="Beschreiben Sie den gewünschten Kurs oder das Thema..." 
                      className="min-h-[100px] resize-none"
                      value={customRequestText}
                      onChange={(e) => setCustomRequestText(e.target.value)}
                      disabled={!!categorizedResult}
                    />
                    {!categorizedResult && (
                      <Button 
                        onClick={handleCategorize} 
                        disabled={!customRequestText.trim() || isCategorizing}
                        className="w-full mt-2"
                        variant="secondary"
                      >
                        {isCategorizing ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Analysiere mit KI...
                          </>
                        ) : (
                          <>
                            <Wand2 className="mr-2 h-4 w-4" />
                            KI-Kategorisierung
                          </>
                        )}
                      </Button>
                    )}
                  </div>

                  {/* Step 2: Categorization Result */}
                  {categorizedResult && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="space-y-4 pt-4 border-t"
                    >
                      <div className="grid gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="proposed-name">Vorgeschlagener Name</Label>
                          <Input 
                            id="proposed-name"
                            value={categorizedResult.proposedName}
                            onChange={(e) => setCategorizedResult({...categorizedResult, proposedName: e.target.value})}
                          />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="category">Kategorie</Label>
                            <Select 
                              value={categorizedResult.category} 
                              onValueChange={(val) => {
                                // Reset subcategory when main category changes
                                const newCat = productHierarchy.find(c => c.label === val);
                                setCategorizedResult({
                                  ...categorizedResult, 
                                  category: val,
                                  subcategory: newCat?.children?.[0]?.label || ""
                                });
                              }}
                            >
                              <SelectTrigger className="bg-white dark:bg-zinc-950">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="z-[60] bg-white dark:bg-zinc-950 border shadow-xl">
                                {productHierarchy.map(cat => (
                                  <SelectItem key={cat.id} value={cat.label}>
                                    {cat.label}
                                  </SelectItem>
                                ))}
                                <SelectItem value="Sonstiges">Sonstiges</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="subcategory">Unterkategorie</Label>
                            <Select 
                              value={categorizedResult.subcategory} 
                              onValueChange={(val) => setCategorizedResult({...categorizedResult, subcategory: val})}
                              disabled={!currentDialogCategory?.children}
                            >
                              <SelectTrigger className="bg-white dark:bg-zinc-950">
                                <SelectValue placeholder="Bitte wählen" />
                              </SelectTrigger>
                              <SelectContent className="z-[60] bg-white dark:bg-zinc-950 border shadow-xl">
                                {currentDialogCategory?.children ? (
                                  currentDialogCategory.children.map(sub => (
                                    <SelectItem key={sub.id} value={sub.label}>
                                      {sub.label}
                                    </SelectItem>
                                  ))
                                ) : (
                                  <SelectItem value="Sonstiges">Sonstiges</SelectItem>
                                )}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </div>

                <DialogFooter>
                   {categorizedResult ? (
                      <div className="flex gap-2 w-full">
                        <Button variant="outline" className="flex-1" onClick={() => setCategorizedResult(null)}>Zurück</Button>
                        <Button className="flex-1" onClick={handleSaveCustomRequest}>Übernehmen</Button>
                      </div>
                   ) : (
                     <Button variant="ghost" onClick={() => setIsCustomRequestOpen(false)}>Abbrechen</Button>
                   )}
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        )}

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
                    {filteredProducts.map((res, idx) => {
                      const isSelected = selectedProducts.includes(res.item);
                      return (
                        <button
                          key={idx}
                          onClick={() => toggleProduct(res.item)}
                          className={`
                            flex items-center justify-between w-full p-4 rounded-lg border transition-all text-left group bg-white dark:bg-zinc-900
                            ${isSelected ? "border-primary shadow-sm" : "hover:border-primary/50 hover:shadow-sm"}
                          `}
                        >
                          <div className="flex items-center gap-3">
                             <div className={`
                              h-5 w-5 rounded border flex items-center justify-center transition-colors
                              ${isSelected ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground/30 bg-white dark:bg-zinc-900"}
                            `}>
                              {isSelected && <Check className="h-3 w-3" />}
                            </div>
                            <div>
                              <div className={`font-medium transition-colors ${isSelected ? "text-primary" : "group-hover:text-primary"}`}>
                                {res.item}
                              </div>
                              <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                {res.path[0].label} <ChevronRight className="h-3 w-3" /> {res.path[1].label}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-4">
                    <p>Keine Standard-Produkte gefunden.</p>
                    <Button variant="outline" className="bg-white dark:bg-zinc-900" onClick={() => {
                      setSearchTerm("");
                      setIsCustomRequestOpen(true);
                    }}>
                      Als Freitextwunsch erfassen
                    </Button>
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
                  // Count selected items in this category tree
                  const selectedCount = selectedProducts.filter(p => 
                    cat.children?.some(c => c.items?.includes(p))
                  ).length;

                  return (
                    <button
                      key={cat.id}
                      onClick={() => setLevel1(cat)}
                      className={`
                        relative flex flex-col items-start p-6 rounded-xl border transition-all text-left group h-full bg-white dark:bg-zinc-900
                        ${selectedCount > 0 ? "border-primary/40 shadow-sm" : "hover:border-primary/40 hover:shadow-md"}
                      `}
                    >
                      {selectedCount > 0 && (
                        <Badge className="absolute top-4 right-4 bg-primary text-primary-foreground pointer-events-none">
                          {selectedCount}
                        </Badge>
                      )}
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
                <Button 
                  onClick={() => setLevel1(null)}
                  variant="outline"
                  size="sm"
                  className="mb-6 bg-white dark:bg-zinc-900"
                  data-testid="button-back-to-overview"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Zurück zur Übersicht
                </Button>

                <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                  <span className="text-muted-foreground font-normal">{level1.label}</span>
                  <span className="text-muted-foreground">/</span>
                  <span>Bereich wählen</span>
                </h2>

                <div className="grid gap-3">
                  {level1.children?.map((sub) => {
                    const selectedCount = selectedProducts.filter(p => sub.items?.includes(p)).length;
                    return (
                      <button
                        key={sub.id}
                        onClick={() => setLevel2(sub)}
                        className={`
                          relative flex items-center justify-between w-full p-5 rounded-xl border transition-all text-left group bg-white dark:bg-zinc-900
                          ${selectedCount > 0 ? "border-primary/40 shadow-sm" : "hover:border-primary/40 hover:shadow-sm"}
                        `}
                      >
                        <div>
                          <div className="font-medium text-lg group-hover:text-primary transition-colors flex items-center gap-2">
                            {sub.label}
                            {selectedCount > 0 && (
                              <Badge variant="secondary" className="ml-2 text-xs h-5 px-1.5">
                                {selectedCount} gewählt
                              </Badge>
                            )}
                          </div>
                          <div className="text-sm text-muted-foreground mt-1">
                            {sub.items?.length || 0} Kurse verfügbar
                          </div>
                        </div>
                        <div className="h-8 w-8 rounded-full bg-muted/50 flex items-center justify-center group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                          <ChevronRight className="h-4 w-4" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            ) :

            /* VIEW: Level 3 Items (Multi-select) */
            (
              <motion.div 
                key="level3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                 <Button 
                  onClick={() => setLevel2(null)}
                  variant="outline"
                  size="sm"
                  className="mb-6 bg-white dark:bg-zinc-900"
                  data-testid="button-back-to-category"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Zurück zu {level1.label}
                </Button>

                <h2 className="text-xl font-semibold mb-6 flex items-center gap-2 flex-wrap">
                  <span className="text-muted-foreground font-normal">{level2.label}</span>
                  <span className="text-muted-foreground">/</span>
                  <span>Kurse wählen</span>
                </h2>

                <ScrollArea className="h-[60vh] pr-4 bg-transparent">
                  <div className="grid gap-2 pb-20 bg-transparent">
                    {level2.items?.map((item) => {
                      const isSelected = selectedProducts.includes(item);
                      return (
                        <button
                          key={item}
                          onClick={() => toggleProduct(item)}
                          className={`
                            relative flex items-center w-full p-4 rounded-lg border transition-all text-left bg-white dark:bg-zinc-900
                            ${isSelected 
                              ? "border-primary shadow-sm z-10" 
                              : "border-border hover:border-primary/30 hover:shadow-sm"
                            }
                          `}
                        >
                          <div className={`
                            mr-4 flex-shrink-0 h-5 w-5 rounded border flex items-center justify-center transition-colors
                            ${isSelected ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground/30 bg-white dark:bg-zinc-900"}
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

        {/* Footer Action Bar (Multi-select) */}
        <AnimatePresence>
          {hasSelection && (
            <motion.div 
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="fixed bottom-0 left-0 right-0 z-50 bg-gradient-to-t from-zinc-200 to-zinc-100 dark:from-zinc-900 dark:to-zinc-800 border-t border-zinc-300 dark:border-zinc-600 shadow-2xl"
            >
              <div className="px-4 md:px-6 py-4 w-full max-w-4xl mx-auto flex flex-col gap-4">
                
                <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-700 pb-3">
                  <div className="text-sm font-medium text-foreground">
                    {selectedProducts.length} Produkte + {categorizedResult ? "1 Freitext" : "0 Freitext"}
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      onClick={handleReset} 
                      size="sm" 
                      variant="secondary"
                      className="cursor-pointer rounded-lg shadow-none bg-gray-500 hover:bg-gray-600 text-white"
                      data-testid="button-reset"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    <Button 
                      onClick={handleSave} 
                      size="sm" 
                      className="cursor-pointer rounded-lg px-6 font-semibold shadow-none bg-green-600 hover:bg-green-700 text-white"
                      data-testid="button-save"
                    >
                      <Save className="h-4 w-4 mr-2" />
                      Speichern
                    </Button>
                  </div>
                </div>

                {/* Selection Accordion */}
                <div className="w-full">
                  <button 
                    onClick={() => setIsSelectionExpanded(!isSelectionExpanded)}
                    className="w-full flex items-center gap-2 text-sm text-foreground hover:text-primary py-2 transition-colors font-medium"
                  >
                    {isSelectionExpanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                    <span>Auswahl anzeigen</span>
                  </button>
                  
                  {isSelectionExpanded && (
                    <div className="space-y-2 mt-2 pb-2">
                      {selectedProducts.map(p => (
                        <div 
                          key={p} 
                          className="flex items-center justify-between bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-sm text-foreground group hover:border-primary/50 transition-colors"
                        >
                          <span className="flex-1">{p}</span>
                          <button 
                            onClick={() => removeProduct(p)} 
                            className="ml-2 p-1 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded transition-colors text-muted-foreground hover:text-destructive"
                            data-testid={`remove-${p}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                      {categorizedResult && (
                        <div 
                          className="flex items-center justify-between bg-white dark:bg-zinc-800 border border-dashed border-zinc-300 dark:border-zinc-600 rounded-lg px-3 py-2 text-sm text-foreground group hover:border-primary/50 transition-colors"
                        >
                          <div className="flex items-center gap-2 flex-1">
                            <MessageSquarePlus className="h-4 w-4" />
                            <span>{categorizedResult.proposedName}</span>
                          </div>
                          <button 
                            onClick={() => setCategorizedResult(null)} 
                            className="ml-2 p-1 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded transition-colors text-muted-foreground hover:text-destructive"
                            data-testid="remove-custom-request"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Success Dialog */}
        <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
          <DialogContent className="sm:max-w-[500px] bg-white dark:bg-zinc-950 z-[60] border shadow-xl">
            <DialogHeader>
              <DialogTitle className="text-2xl text-center flex flex-col items-center gap-4 pt-4">
                <div className="h-16 w-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <Check className="h-8 w-8 text-green-600 dark:text-green-400" />
                </div>
                Erfolgreich gespeichert!
              </DialogTitle>
            </DialogHeader>
            <div className="py-6 text-center space-y-4">
              <p className="text-lg text-muted-foreground">
                Die Produktwünsche wurden erfolgreich in HubSpot gespeichert.
              </p>
              <div className="bg-muted/30 rounded-lg p-4 text-sm text-left space-y-2">
                <div>
                  <span className="font-medium">Contact ID:</span> {contactId}
                </div>
                <div>
                  <span className="font-medium">Produkte:</span> {selectedProducts.length} ausgewählt
                  {categorizedResult && " + 1 Freitextwunsch"}
                </div>
              </div>
              <p className="text-base text-muted-foreground pt-4">
                Sie können dieses Fenster jetzt schließen.
              </p>
            </div>
            <DialogFooter>
              <Button 
                onClick={() => setShowSuccessDialog(false)} 
                className="w-full bg-primary hover:bg-primary/90"
              >
                Verstanden
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

      </div>
    </div>
  );
}
