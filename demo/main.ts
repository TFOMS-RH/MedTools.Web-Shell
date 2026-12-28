import { createAdminDemoTransport } from "../src/modules/admin/demo/transport";
import { adminPermissions } from "../src/modules/admin/model/permissions";
import { useAuthStore } from "../src/modules/auth/stores/authStore";
import { createDocumentsDemoTransport } from "../src/modules/healthTrack/demo/transport";
import apiClient from "../src/shared/api/client/apiClient";

if (import.meta.env.DEV && import.meta.env.MODE === "demo") {
  const admin = createAdminDemoTransport();
  const healthTrack = createDocumentsDemoTransport();
  apiClient.defaults.adapter = (config) =>
    config.url?.startsWith("/health-track/")
      ? healthTrack.adapter(config)
      : admin.adapter(config);

  const requested = new URLSearchParams(location.search).get("account");
  if (requested === "admin" || requested === "user") {
    sessionStorage.setItem("demoAccount", requested);
  }
  const account = sessionStorage.getItem("demoAccount") ?? "admin";
  const isAdmin = account === "admin";
  if (account !== "guest") {
    useAuthStore.setState({
      accessToken: null,
      isInitialized: true,
      organizationCode: "19000",
      user: {
        id: "demo-session",
        organizationId: "00000000-0000-0000-0000-000000000001",
        userName: isAdmin ? "demo.admin" : "demo.user",
        firstName: "Алексей",
        lastName: "Тестов",
        middleName: "Иванович",
        email: isAdmin ? "admin@example.invalid" : "user@example.invalid",
        contactPhone: null,
        birthDate: "1990-01-01",
      },
      permissions: [
        ...(isAdmin ? Object.values(adminPermissions) : []),
        "healthtrack.access",
        "healthtrack.documents.read",
        "healthtrack.documents.read_details",
        "healthtrack.documents.check",
        "healthtrack.documents.delete",
        "healthtrack.export.aggregated",
        "healthtrack.export.responses",
      ],
    });
    useAuthStore.subscribe(({ user }) => {
      if (!user) sessionStorage.setItem("demoAccount", "guest");
    });
  }
  await import("../src/app/main");
}
