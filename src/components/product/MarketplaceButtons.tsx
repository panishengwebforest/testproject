import { ExternalLink } from "lucide-react";
import type { Marketplace, Product } from "@/types/product";
import { Button } from "@/components/common/Button";
const LABEL: Record<Marketplace, string> = { amazon: "Amazon", flipkart: "Flipkart" };
export function MarketplaceButtons({ product, verb = "Buy on", compact }: { product: Product; verb?: string; compact?: boolean }) {
  return (
    <div className={`grid gap-3 ${compact ? "" : "sm:grid-cols-2"}`}>
      {(["amazon", "flipkart"] as const).map((m) => {
        const url = product.marketplaces[m];
        const text = `${verb} ${LABEL[m]}`;
        return /^https:\/\//.test(url)
          ? <Button key={m} href={url} variant={m === "amazon" ? "solid" : "outline"}>{text}<ExternalLink size={15} aria-hidden /><span className="sr-only">(opens in a new tab)</span></Button>
          : <Button key={m} disabled variant="outline">{LABEL[m]}: Coming Soon</Button>;
      })}
    </div>
  );
}
