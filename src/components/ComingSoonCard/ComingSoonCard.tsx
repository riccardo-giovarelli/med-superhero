import { useTranslations } from "next-intl";
import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ComingSoonCardProps } from "./ComingSoonCard.type";

/** Placeholder card rendered for authenticated sections not yet implemented. */
export function ComingSoonCard({ title, description }: ComingSoonCardProps) {
  const t = useTranslations("Common.comingSoon");

  return (
    <Card>
      <CardHeader className="gap-2">
        <Badge variant="secondary" className="w-fit gap-1.5">
          <Clock className="size-3.5" aria-hidden="true" />
          {t("badge")}
        </Badge>
        <CardTitle className="text-xl">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{t("description")}</p>
      </CardContent>
    </Card>
  );
}
