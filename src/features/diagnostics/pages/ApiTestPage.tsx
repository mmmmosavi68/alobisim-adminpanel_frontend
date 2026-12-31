import { Activity, Loader2, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { FormAlert } from "@/components/shared/form-alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useApiError } from "@/hooks/use-api-error";
import { API_BASE_URL } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n/i18n-context";
import { testHomeGet, testHomePost } from "@/services/home.service";

export function ApiTestPage() {
  const { t } = useI18n();
  const { errorText } = useApiError();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<unknown>(null);

  async function runGet() {
    setLoading(true);
    setError(null);
    try {
      const data = await testHomeGet();
      setResult(data);
      toast.success(t("diagnostics.successMsg"));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }

  async function runPost() {
    setLoading(true);
    setError(null);
    try {
      const data = await testHomePost({
        id: 101,
        name: "AloBisim Health Check",
        email: "health@alobisim.ir",
      });
      setResult(data);
      toast.success(t("diagnostics.successMsg"));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("diagnostics.title")}
        description={t("diagnostics.description")}
        crumbs={[{ label: t("diagnostics.title") }]}
      />

      <Card>
        <CardHeader>
          <CardTitle>{t("diagnostics.endpointUrl")}</CardTitle>
          <CardDescription dir="ltr" className="text-start font-mono text-xs">
            {API_BASE_URL || window.location.origin}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <Button type="button" disabled={loading} onClick={() => void runGet()}>
              {loading ? <Loader2 className="size-4 animate-spin" /> : <Activity className="size-4" />}
              {t("diagnostics.runGet")}
            </Button>
            <Button type="button" variant="outline" disabled={loading} onClick={() => void runPost()}>
              {loading ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              {t("diagnostics.runPost")}
            </Button>
          </div>

          <FormAlert message={error} />

          {result ? (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                {t("diagnostics.resultTitle")}
              </p>
              <pre
                dir="ltr"
                className="overflow-auto rounded-lg border bg-muted/40 p-3 text-xs"
              >
                {JSON.stringify(result, null, 2)}
              </pre>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
