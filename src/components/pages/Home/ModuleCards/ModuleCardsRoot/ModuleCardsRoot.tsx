import { ModuleCard } from "../ModuleCard/ModuleCard";
import metaModules from "../../../../../../modules.json";
import styles from "./styles.module.scss";
import { useAuthStore } from "../../../../../modules/auth/stores/authStore";

const modules = [
  {
    ...metaModules.RControl,
    navigatePath: "/rcontrol",
    accentColor: "var(--mt-rcontrol-accent)",
    coverBackground: "var(--mt-rcontrol-cover)",
    requiredPermission: null,
  },
  {
    ...metaModules.MedView,
    navigatePath: "/med-view",
    accentColor: "var(--mt-medview-accent)",
    coverBackground: "var(--mt-medview-cover)",
    requiredPermission: null,
  },
  {
    ...metaModules.HealthTrack,
    navigatePath: "/health-track",
    accentColor: "var(--mt-healthtrack-accent)",
    coverBackground: "var(--mt-healthtrack-cover)",
    requiredPermission: "healthtrack.access",
  },
  {
    ...metaModules.ActsReconcile,
    navigatePath: "/modules/acts-reconcile",
    accentColor: "var(--mt-acts-accent)",
    coverBackground: "var(--mt-acts-cover)",
    requiredPermission: "acts_reconcile.access",
  },
];

export const ModuleCardsRoot = () => {
  const permissions = useAuthStore((state) => state.permissions);

  const visibleModules = modules.filter(
    (mod) =>
      !mod.requiredPermission || permissions.includes(mod.requiredPermission),
  );

  return (
    <section className={styles.modulesGroup}>
      {visibleModules.map((module) => (
        <ModuleCard
          key={module.navigatePath}
          displayName={module.DisplayName}
          moduleDescription={module.Description}
          navigatePath={module.navigatePath}
          accentColor={module.accentColor}
          coverBackground={module.coverBackground}
        />
      ))}
    </section>
  );
};
