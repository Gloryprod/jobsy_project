// Sans bloc autour de la page : la transition du lot A3 (ChangementDePage) ne part que si rien ne l'enveloppe.
// Les notifications sont rendues une seule fois, par app/layout.tsx (NotificationsSysteme)
export default function LoginLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
