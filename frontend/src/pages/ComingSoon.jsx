import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CurtainHeading } from "@/components/ui/curtain-heading";
import { getRestaurants } from "@/services/dashboardService";

export function ComingSoon({ title = "Module", description }) {
  const navigate = useNavigate();
  const [restaurants, setRestaurants] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    getRestaurants().then((list) => {
      setRestaurants(list);
      setSelected(list[0] || null);
    });
  }, []);

  return (
    <DashboardLayout
      restaurants={restaurants}
      selectedRestaurant={selected}
      onSelectRestaurant={setSelected}
      searchQuery=""
      onSearchChange={() => {}}
      notifications={[]}
      syncState="synced"
      pendingCount={0}
      layoutKey={title}
      onLogout={() => navigate("/")}
    >
      <Card className="flex min-h-[340px] flex-col items-start justify-center p-8 sm:p-12">
        <CurtainHeading
          tag="h2"
          className="font-display text-3xl font-normal tracking-[-0.02em] text-foreground"
        >
          {title}
        </CurtainHeading>
        <CurtainHeading tag="p" className="mt-2 max-w-md text-sm text-muted">
          {description ||
            `Only the Owner Overview screen is built in this release. ${title} connects to the backend API in the next milestone.`}
        </CurtainHeading>
        <Button onClick={() => navigate("/")} className="mt-6">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to overview
        </Button>
      </Card>
    </DashboardLayout>
  );
}

export default ComingSoon;
