import { AppShell } from "./components/AppShell.tsx";
import { SetupNotice } from "./components/SetupNotice.tsx";
import { TelemetryProvider } from "./hooks/telemetry.tsx";
import { useHashRoute } from "./hooks/useHashRoute.ts";
import { appConfig, isConfigured } from "./lib/config.ts";
import { HistoryPage } from "./pages/HistoryPage.tsx";
import { OverviewPage } from "./pages/OverviewPage.tsx";
import { SettingsPage } from "./pages/SettingsPage.tsx";

export default function App() {
  const route = useHashRoute();
  if (!isConfigured) return <SetupNotice />;

  return (
    <TelemetryProvider deviceId={appConfig.deviceId}>
      <AppShell route={route}>
        {route === "overview" && <OverviewPage />}
        {route === "history" && <HistoryPage />}
        {route === "settings" && <SettingsPage />}
      </AppShell>
    </TelemetryProvider>
  );
}
