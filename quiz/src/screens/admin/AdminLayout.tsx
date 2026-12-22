import type { ReactNode } from "react";
import { Entete, Page } from "../../components/ui/Page";
import { Bouton } from "../../components/ui/Bouton";
import { Surtitre } from "../../components/ui/Carte";
import { deconnecterAdmin } from "../../lib/acces-admin";
import { naviguer } from "../../lib/routeur";

export function AdminLayout({ titre, children, retour }: { titre: string; children: ReactNode; retour?: { libelle: string; chemin: string } }) {
  return (
    <>
      <Entete
        retour={retour ?? { libelle: "Administration", chemin: "/admin/accueil" }}
        actions={
          <Bouton
            variante="discret"
            className="text-sm"
            onClick={() => {
              deconnecterAdmin();
              naviguer("/admin");
            }}
          >
            Quitter l'administration
          </Bouton>
        }
      />
      <Page>
        <div className="mb-8 space-y-2">
          <Surtitre>Administration</Surtitre>
          <h1 className="text-4xl">{titre}</h1>
        </div>
        {children}
      </Page>
    </>
  );
}
