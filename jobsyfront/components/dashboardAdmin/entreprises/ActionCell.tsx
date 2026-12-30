"use client"

import { useState } from "react"
import { Entreprise } from "@/app/dashboard/admin/entreprises/list/columns" 
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { MoreHorizontal, Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useRouter } from "next/navigation"


export const ActionCell = ({ entreprise }: { entreprise: Entreprise }) => {
  const [showDetails, setShowDetails] = useState(false)
  const router = useRouter()

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button aria-label={`Actions : ${entreprise.nom_entreprise}`} variant="ghost" className="h-8 w-8 p-0 cursor-pointer">
            <MoreHorizontal aria-hidden="true" className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Actions</DropdownMenuLabel>
          <DropdownMenuItem onClick={() => setShowDetails(true)} className="cursor-pointer">
            <Eye className="h-4 w-4" /> Détails
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => router.push(`/dashboard/admin/entreprises/${entreprise.id}/missions`)} className="cursor-pointer"><Eye className="h-4 w-4" />Missions</DropdownMenuItem>          
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Modal de détails */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="w-full rounded-3xl">
          <DialogHeader>
            <div className="flex justify-between items-start">
              <div>
                <DialogTitle className="text-2xl font-bold">{entreprise.nom_entreprise}</DialogTitle>
                {/* <DialogDescription className="text-lg text-primary">{mission.company}</DialogDescription> */}
              </div>
              
            </div>
          </DialogHeader>

          <div className="grid gap-4 py-4 no-scrollbar -mx-4 max-h-[50vh] overflow-y-auto px-4">
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                    <p className="text-sm font-medium text-muted-foreground">Localisation</p>
                    <p>{entreprise.localisation}</p>
                </div>

                <div>
                    <p className="text-sm font-medium text-muted-foreground">Secteur d&apos;activité</p>
                    <p>{entreprise.secteur_activite}</p>
                </div>
              
                <div className="space-y-2 border-t pt-4 ">
                    <p className="text-sm font-medium text-muted-foreground">Description</p>
                    <p className="text-sm leading-relaxed">{entreprise.description}</p>
                </div>

                <div className="space-y-2 border-t pt-4 ">
                    <p className="text-sm font-medium text-muted-foreground">Contacts</p>
                    <p>{entreprise.contact_entreprise?.nom_promoteur}</p>
                    <p>{entreprise.contact_entreprise?.telephone}</p>
                    <p>{entreprise.contact_entreprise?.email}</p>
                </div>


            </div>
          </div>
        </DialogContent>
    </Dialog>
    </>
  )
}