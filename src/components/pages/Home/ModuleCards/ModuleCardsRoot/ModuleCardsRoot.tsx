import { ModuleCard } from "../ModuleCard/ModuleCard";
import projects from "../../../../../../projects.json";
import styles from "./styles.module.scss";
import { useAuthStore } from "../../../../../modules/auth/stores/authStore";
import { adminPermissions } from "../../../../../modules/admin/model/permissions";

const modules = [
  {
    ...projects.RControl,
    navigatePath: "/rcontrol",
    accentColor: "var(--mt-rcontrol-accent)",
    coverBackground: "var(--mt-rcontrol-cover)",
    requiredPermission: null,
  },
  {
    ...projects.MedView,
    navigatePath: "/med-view",
    accentColor: "var(--mt-medview-accent)",
    coverBackground: "var(--mt-medview-cover)",
    requiredPermission: null,
  },
  {
    ...projects.HealthTrack,
    navigatePath: "/health-track",
    accentColor: "var(--mt-healthtrack-accent)",
    coverBackground: "var(--mt-healthtrack-cover)",
    requiredPermission: "healthtrack.access",
  },
  {
    ...projects.ActsReconcile,
    navigatePath: "/modules/acts-reconcile",
    accentColor: "var(--mt-acts-accent)",
    coverBackground: "var(--mt-acts-cover)",
    requiredPermission: "acts_reconcile.access",
  },
];

export const ModuleCardsRoot = () => {
  const permissions = useAuthStore((state) => state.permissions);

  const visibleModules = modules.filter(
    (mod) => !mod.requiredPermission || permissions.includes(mod.requiredPermission)
  );

  const adminPath = [
    {
      path: "/admin/users",
      permissions: [adminPermissions.readUsers, adminPermissions.createUsers],
    },
    {
      path: "/admin/roles",
      permissions: [adminPermissions.readRoles, adminPermissions.createRoles],
    },
    {
      path: "/admin/permissions",
      permissions: [
        adminPermissions.readPermissions,
        adminPermissions.createPermissions,
      ],
    },
  ].find((section) =>
    section.permissions.some((permission) => permissions.includes(permission)),
  )?.path;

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
      {adminPath && (
        <ModuleCard
          displayName="Администрирование"
          moduleDescription="Пользователи, роли и разрешения платформы"
          navigatePath={adminPath}
          accentColor="var(--mt-text-primary)"
          coverBackground="var(--mt-surface-subtle)"
        />
      )}
    </section>
  );
};
