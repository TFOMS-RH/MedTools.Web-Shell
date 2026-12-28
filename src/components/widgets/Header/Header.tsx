import { Link } from "react-router";
import type { AuthUser } from "../../../modules/auth/types/AuthUser";
import { AccountMenu } from "./AccountMenu";
import { AppearanceSettings } from "./AppearanceSettings";
import styles from "./styles.module.scss";

interface HeaderProps {
  variant?: "home" | "workspace";
  currentModule?: string | null;
  user: AuthUser | null;
  onLogin: () => void;
}

export const Header = ({
  variant = "home",
  currentModule,
  user,
  onLogin,
}: HeaderProps) => {
  return (
    <header
      className={[
        styles.headerContainer,
        variant === "workspace" ? styles.workspace : "",
      ].join(" ")}
    >
      <div className={styles.header}>
        <div className={styles.navigation}>
          <Link to="/" className={styles.brand}>
            <span>MedTools</span>
          </Link>

          {currentModule && (
            <>
              <span className={styles.separator}>/</span>
              <span className={styles.currentModule}>{currentModule}</span>
            </>
          )}
        </div>

        <AppearanceSettings />
        {user ? (
          <AccountMenu user={user} />
        ) : (
          <button
            type="button"
            className={styles.loginButton}
            onClick={onLogin}
          >
            Войти
          </button>
        )}
      </div>
    </header>
  );
};
