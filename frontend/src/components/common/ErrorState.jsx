import React from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CurtainHeading } from "@/components/ui/curtain-heading";

export function ErrorState({
  title = "Could not load overview",
  description = "Something went wrong while fetching restaurant data.",
  onRetry,
}) {
  return (
    <Card
      role="alert"
      className="flex flex-col items-center justify-center p-10 text-center"
    >
      <AlertCircle className="h-5 w-5 text-danger mb-2.5" aria-hidden="true" />
      <CurtainHeading tag="h3" center className="text-sm font-semibold text-foreground">
        {title}
      </CurtainHeading>
      <CurtainHeading tag="p" center className="mt-1 max-w-sm text-xs text-muted">
        {description}
      </CurtainHeading>
      {onRetry && (
        <Button onClick={onRetry} className="mt-4">
          <RotateCcw className="h-3.5 w-3.5" />
          Retry
        </Button>
      )}
    </Card>
  );
}

export default ErrorState;
