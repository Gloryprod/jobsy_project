import Header from "@/components/Home/layout/Header";
import Footer from "@/components/Home/layout/Footer";
import { Accueil } from "@/components/accueil/Accueil";
import { ChangementDePage } from "@/components/systeme/ChangementDePage";

// L'accueil public, refait au lot 6b de la refonte : voir components/accueil
export default function HomePage() {
  return (
    <>
      <Header />
      <ChangementDePage>
        <Accueil />
      </ChangementDePage>
      <Footer />
    </>
  );
}
