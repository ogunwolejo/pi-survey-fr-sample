import { Mail, Phone, MapPin } from "lucide-react";

import type { ProposalData } from "./types";

interface ProposalHeaderProps {
  proposal: ProposalData["proposal"];
}

export function ProposalHeader({ proposal }: ProposalHeaderProps) {
  return (
    <div className="bg-[#FF8401] rounded-xl overflow-hidden shadow-md">
      <div className="px-6 py-8 sm:px-8 sm:py-10">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex items-center justify-center w-11 h-11 bg-white/20 rounded-xl shrink-0">
            <span className="text-white font-bold text-2xl leading-none select-none">
              π
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {proposal.companyName}
          </h1>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-6 sm:gap-y-2">
          <div className="flex items-center gap-2 text-white/90 text-sm">
            <MapPin className="size-4 shrink-0 text-white/70" />
            <span>{proposal.companyAddress}</span>
          </div>
          <div className="flex items-center gap-2 text-white/90 text-sm">
            <Phone className="size-4 shrink-0 text-white/70" />
            <a href={`tel:${proposal.companyPhone}`} className="hover:text-white">
              {proposal.companyPhone}
            </a>
          </div>
          <div className="flex items-center gap-2 text-white/90 text-sm">
            <Mail className="size-4 shrink-0 text-white/70" />
            <a href={`mailto:${proposal.companyEmail}`} className="hover:text-white">
              {proposal.companyEmail}
            </a>
          </div>
        </div>
      </div>

      <div className="bg-white/10 px-6 py-3 sm:px-8">
        <p className="text-white/80 text-xs font-medium uppercase tracking-wider">
          Service Proposal
        </p>
      </div>
    </div>
  );
}
