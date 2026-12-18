import { Header } from "./Header";
import { Sidebar } from "./Sidebar";

export function AppShell({
  queueIds,
  children,
}: {
  queueIds: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="app">
      <Sidebar queueIds={queueIds} />
      <div className="workspace">
        <Header queueIds={queueIds} />
        <main className="main">{children}</main>
      </div>
    </div>
  );
}
