import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Loader2, Users, Sparkles, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

interface CustomRequest {
  contactId: string;
  userInput: string;
  proposedName: string;
  category: string;
  subcategory: string;
  createdAt: string;
}

interface GroupedRequest {
  groupName: string;
  requests: CustomRequest[];
  suggestedCategory?: string;
  suggestedSubcategory?: string;
  isNewCategory?: boolean;
  isNewSubcategory?: boolean;
}

export default function Admin() {
  const [customRequests, setCustomRequests] = useState<CustomRequest[]>([]);
  const [groupedRequests, setGroupedRequests] = useState<GroupedRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGrouping, setIsGrouping] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadCustomRequests();
  }, []);

  const loadCustomRequests = async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/admin/custom-requests");
      
      if (!response.ok) {
        throw new Error("Failed to load custom requests");
      }

      const data = await response.json();
      setCustomRequests(data.customRequests || []);
    } catch (err: any) {
      console.error("Error loading custom requests:", err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGroupRequests = async () => {
    if (customRequests.length === 0) {
      alert("Keine Custom Requests vorhanden zum Gruppieren.");
      return;
    }

    setIsGrouping(true);
    setError(null);

    try {
      const response = await fetch("/api/admin/group-requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ customRequests })
      });

      if (!response.ok) {
        throw new Error("Failed to group requests");
      }

      const data = await response.json();
      setGroupedRequests(data.groups || []);
    } catch (err: any) {
      console.error("Error grouping requests:", err);
      setError(err.message);
    } finally {
      setIsGrouping(false);
    }
  };

  const handleApplyChanges = async () => {
    if (groupedRequests.length === 0) {
      alert("Keine Gruppierungen zum Anwenden vorhanden.");
      return;
    }

    const confirmed = confirm(
      `Möchten Sie die Änderungen für ${groupedRequests.length} Gruppe(n) anwenden?\n\n` +
      `Dies wird die betroffenen Contacts in HubSpot aktualisieren.`
    );

    if (!confirmed) return;

    setIsApplying(true);
    setError(null);

    try {
      const response = await fetch("/api/admin/apply-groups", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ groups: groupedRequests })
      });

      if (!response.ok) {
        throw new Error("Failed to apply changes");
      }

      const data = await response.json();
      
      alert(
        `Erfolgreich aktualisiert!\n\n` +
        `${data.updatedContacts} Contacts wurden in HubSpot aktualisiert.\n\n` +
        `Neue Kategorien für HubSpot:\n${data.newCategories.join("\n")}`
      );

      // Reload data
      await loadCustomRequests();
      setGroupedRequests([]);
    } catch (err: any) {
      console.error("Error applying changes:", err);
      setError(err.message);
    } finally {
      setIsApplying(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground font-sans flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Lade Custom Requests...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <div className="max-w-7xl mx-auto p-6 lg:p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Admin: Custom Requests</h1>
          <p className="text-muted-foreground">
            Verwaltung und Gruppierung von Freitext-Produktwünschen
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-destructive mt-0.5" />
            <div>
              <p className="font-semibold text-destructive">Fehler</p>
              <p className="text-sm text-destructive/90">{error}</p>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Custom Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{customRequests.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Eindeutige Contacts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {new Set(customRequests.map(r => r.contactId)).size}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Gruppen erstellt
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{groupedRequests.length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Actions */}
        <div className="flex gap-3 mb-8">
          <Button
            onClick={handleGroupRequests}
            disabled={isGrouping || customRequests.length === 0}
            size="lg"
            data-testid="button-group-requests"
          >
            {isGrouping ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Gruppiere...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Mit KI gruppieren
              </>
            )}
          </Button>

          {groupedRequests.length > 0 && (
            <Button
              onClick={handleApplyChanges}
              disabled={isApplying}
              variant="default"
              size="lg"
              data-testid="button-apply-changes"
            >
              {isApplying ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Wende an...
                </>
              ) : (
                <>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Änderungen anwenden
                </>
              )}
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column: Custom Requests List */}
          <Card>
            <CardHeader>
              <CardTitle>Alle Custom Requests</CardTitle>
              <CardDescription>
                Freitext-Anfragen von {new Set(customRequests.map(r => r.contactId)).size} Contacts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px] pr-4">
                <div className="space-y-4">
                  {customRequests.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">
                      Keine Custom Requests vorhanden
                    </p>
                  ) : (
                    customRequests.map((request, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className="p-4 bg-card border rounded-lg space-y-2"
                        data-testid={`request-${idx}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 space-y-1">
                            <p className="font-semibold text-sm">{request.userInput}</p>
                            <p className="text-xs text-muted-foreground">
                              Vorschlag: {request.proposedName}
                            </p>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            <Users className="h-3 w-3 mr-1" />
                            {request.contactId.slice(0, 8)}...
                          </Badge>
                        </div>
                        <div className="flex gap-2 text-xs">
                          <Badge variant="secondary">{request.category}</Badge>
                          <Badge variant="secondary">{request.subcategory}</Badge>
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Right Column: Grouped Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle>Empfehlungsplan</CardTitle>
              <CardDescription>
                KI-generierte Gruppierungen zur manuellen Nachbearbeitung
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px] pr-4">
                {groupedRequests.length === 0 ? (
                  <div className="text-center text-muted-foreground py-16">
                    <Sparkles className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Klicken Sie auf "Mit KI gruppieren"</p>
                    <p className="text-sm">um ähnliche Requests zu identifizieren</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {groupedRequests.map((group, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.1 }}
                        className="p-4 bg-primary/5 border border-primary/20 rounded-lg space-y-3"
                        data-testid={`group-${idx}`}
                      >
                        <div className="flex items-start justify-between">
                          <h3 className="font-semibold text-primary">{group.groupName}</h3>
                          {group.isNewCategory && (
                            <Badge variant="default" className="text-xs">NEU</Badge>
                          )}
                        </div>

                        <div className="space-y-1">
                          <p className="text-sm font-medium">Kategorisierung:</p>
                          <div className="flex gap-2">
                            <Badge variant={group.isNewCategory ? "default" : "secondary"}>
                              {group.suggestedCategory}
                            </Badge>
                            <Badge variant={group.isNewSubcategory ? "default" : "secondary"}>
                              {group.suggestedSubcategory}
                            </Badge>
                          </div>
                        </div>

                        <Separator />

                        <div className="space-y-2">
                          <p className="text-xs font-medium text-muted-foreground">
                            Enthaltene Requests ({group.requests.length}):
                          </p>
                          {group.requests.map((req, reqIdx) => (
                            <div
                              key={reqIdx}
                              className="text-xs p-2 bg-background rounded border"
                            >
                              <p className="font-medium">{req.userInput}</p>
                              <p className="text-muted-foreground">
                                Contact: {req.contactId.slice(0, 12)}...
                              </p>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
