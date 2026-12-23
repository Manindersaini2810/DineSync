import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
      <Card className="flex min-h-[360px] flex-col items-start justify-center p-8 sm:p-12">
        <p className="text-[11px] font-medium uppercase tracking-wider text-[#A1A1AA]">
          Planned module
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">
          {title}
        </h2>
        <p className="mt-2 max-w-md text-sm text-[#A1A1AA]">
          {description ||
            `Only the Owner Overview screen is built in this release. ${title} will connect to the Express and MongoDB backend in the next milestone.`}
        </p>
        <Button onClick={() => navigate("/")} className="mt-6">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Overview
        </Button>
      </Card>
    </DashboardLayout>
  );
}

export default ComingSoon;
