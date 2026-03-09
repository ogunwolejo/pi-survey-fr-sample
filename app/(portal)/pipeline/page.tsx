"use client";

import { useCurrentUser } from "@/src/hooks/useCurrentUser";
import { PipelineBoard } from "@/src/components/pipeline/PipelineBoard";
import { DraftingQueue } from "@/src/components/pipeline/DraftingQueue";
import { PLSReviewQueue } from "@/src/components/pipeline/PLSReviewQueue";
import { StakingQueue } from "@/src/components/pipeline/StakingQueue";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/src/components/ui/tabs";
import { Kanban, ClipboardList, Stamp, Anchor } from "lucide-react";

export default function PipelinePage() {
  const currentUser = useCurrentUser();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pipeline</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Track post-field jobs from drafting through delivery
        </p>
      </div>

      <Tabs defaultValue="board">
        <TabsList className="w-auto">
          <TabsTrigger value="board" className="gap-1.5">
            <Kanban className="h-3.5 w-3.5" />
            Board
          </TabsTrigger>
          <TabsTrigger value="drafting" className="gap-1.5">
            <ClipboardList className="h-3.5 w-3.5" />
            Drafting Queue
          </TabsTrigger>
          <TabsTrigger value="pls-review" className="gap-1.5">
            <Stamp className="h-3.5 w-3.5" />
            PLS Review
          </TabsTrigger>
          <TabsTrigger value="staking" className="gap-1.5">
            <Anchor className="h-3.5 w-3.5" />
            Staking Queue
          </TabsTrigger>
        </TabsList>

        <TabsContent value="board" className="mt-4">
          <PipelineBoard userRole={currentUser?.role} />
        </TabsContent>

        <TabsContent value="drafting" className="mt-4">
          <DraftingQueue
            currentUserId={currentUser?.userId ?? ""}
            userRole={currentUser?.role}
          />
        </TabsContent>

        <TabsContent value="pls-review" className="mt-4">
          <PLSReviewQueue userRole={currentUser?.role} />
        </TabsContent>

        <TabsContent value="staking" className="mt-4">
          <StakingQueue />
        </TabsContent>
      </Tabs>
    </div>
  );
}
