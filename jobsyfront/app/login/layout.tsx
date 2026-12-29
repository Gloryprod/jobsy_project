// Les notifications sont rendues une seule fois, par app/layout.tsx (NotificationsSysteme)
export default function LoginLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <div className="min-h-screen">{children}</div>;
}
