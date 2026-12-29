import { useId, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Dialog, IconButton, Popover } from "@mui/material";
import CloseRounded from "@mui/icons-material/CloseRounded";
import LogoutRounded from "@mui/icons-material/LogoutRounded";
import ManageAccountsOutlined from "@mui/icons-material/ManageAccountsOutlined";
import PersonOutlineRounded from "@mui/icons-material/PersonOutlineRounded";
import { adminPermissions, getAvailableAdminSections } from "../../../modules/admin/model/permissions";
import { useAdminOrganizationsQuery } from "../../../modules/admin/model/useAdminUsersQueries";
import { useAuthStore } from "../../../modules/auth/stores/authStore";
import type { AuthUser } from "../../../modules/auth/types/AuthUser";
import { formatDate } from "../../../shared/helpers/formatDate";
import styles from "./styles.module.scss";

export function AccountMenu({ user }: { user: AuthUser }) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const id = useId();
  const navigate = useNavigate();
  const permissions = useAuthStore((state) => state.permissions);
  const adminPath = getAvailableAdminSections(permissions)[0]?.to;
  const canReadOrganizations = permissions.includes(adminPermissions.readOrganizations);
  const organizations = useAdminOrganizationsQuery(
    canReadOrganizations && !!user.organizationId && (!!anchor || profileOpen),
  );
  const organization = canReadOrganizations
    ? organizations.data?.find((item) => item.id === user.organizationId)?.name
    : null;
  const names = [user.firstName.trim(), user.lastName.trim()].filter(Boolean);
  const initials = (names.map((name) => name[0]).join("") || user.userName.slice(0, 2)).toUpperCase();
  const close = () => setAnchor(null);

  const logout = () => {
    close();
    useAuthStore.getState().clearSession();
    navigate("/login", { replace: true });
  };

  return (
    <>
      <button
        type="button"
        className={styles.avatar}
        aria-label="Открыть меню пользователя"
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        aria-controls={anchor ? id : undefined}
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        {initials}
      </button>
      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          paper: { id, role: "dialog", "aria-label": "Учётная запись", className: styles.account },
        }}
      >
        <div className={styles.identity}>
          <span className={styles.initials} aria-hidden="true">{initials}</span>
          <div>
            {names.length > 0 && <strong>{names.join(" ")}</strong>}
            <p>{user.userName}</p>
            {organization && <p>{organization}</p>}
          </div>
        </div>
        <button
          type="button"
          className={styles.action}
          onClick={() => {
            close();
            setProfileOpen(true);
          }}
        >
          <PersonOutlineRounded fontSize="small" /> Мой профиль
        </button>
        {adminPath && (
          <Link className={styles.action} to={adminPath} onClick={close}>
            <ManageAccountsOutlined fontSize="small" /> Администрирование
          </Link>
        )}
        <hr />
        <button type="button" className={styles.action} onClick={logout}>
          <LogoutRounded fontSize="small" /> Выйти из аккаунта
        </button>
      </Popover>
      <Dialog
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        aria-labelledby={id + "-profile"}
        slotProps={{ paper: { className: styles.profile } }}
      >
        <div className={styles.profileTitle}>
          <strong id={id + "-profile"}>Мой профиль</strong>
          <IconButton size="small" aria-label="Закрыть" onClick={() => setProfileOpen(false)}>
            <CloseRounded fontSize="small" />
          </IconButton>
        </div>
        <dl>
          <dt>ФИО</dt>
          <dd>{[user.lastName, user.firstName, user.middleName].filter(Boolean).join(" ")}</dd>
          <dt>Логин</dt>
          <dd>{user.userName}</dd>
          {organization && <><dt>Организация</dt><dd>{organization}</dd></>}
          {user.email && <><dt>Электронная почта</dt><dd>{user.email}</dd></>}
          {user.contactPhone && <><dt>Телефон</dt><dd>{user.contactPhone}</dd></>}
          {user.birthDate && <><dt>Дата рождения</dt><dd>{formatDate(user.birthDate)}</dd></>}
        </dl>
      </Dialog>
    </>
  );
}
