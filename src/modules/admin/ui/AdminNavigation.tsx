import { NavLink } from "react-router";
import { useAuthStore } from "../../auth/stores/authStore";
import { getAvailableAdminSections } from "../model/permissions";
import styles from "./access.module.scss";

export const AdminNavigation = () => {
  const permissions = useAuthStore((state) => state.permissions);
  return (
    <>
      <header className={styles.workspaceHeading}>
        <h1>Администрирование</h1>
        <p>Управление пользователями, ролями и разрешениями MedTools Web.</p>
      </header>
      <nav className={styles.navigation} aria-label="Разделы администрирования">
        {getAvailableAdminSections(permissions).map((section) => (
          <NavLink key={section.to} to={section.to}>
            {section.label}
          </NavLink>
        ))}
      </nav>
    </>
  );
};
