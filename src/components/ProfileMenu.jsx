import React, { useEffect, useRef, useState } from 'react';

export default function ProfileMenu({ userName, onSignOut, pending }) {
  const [openMode, setOpenMode] = useState(null);
  const profile = useRef(null);
  const trigger = useRef(null);
  const open = openMode !== null;

  useEffect(() => {
    if (!open) return;

    const closeOutside = event => {
      if (!profile.current?.contains(event.target)) setOpenMode(null);
    };
    const dismiss = event => {
      if (event.key !== 'Escape') return;
      setOpenMode(null);
      if (profile.current?.contains(document.activeElement)) trigger.current?.focus();
    };

    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', dismiss);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', dismiss);
    };
  }, [open]);

  return (
    <div
      className="app-profile"
      ref={profile}
      onPointerEnter={event => {
        if (event.pointerType === 'mouse') setOpenMode(mode => mode ?? 'hover');
      }}
      onPointerLeave={event => {
        if (event.pointerType === 'mouse' && !event.currentTarget.contains(document.activeElement)) {
          setOpenMode(mode => mode === 'hover' ? null : mode);
        }
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpenMode(null);
      }}
    >
      <button
        type="button"
        className="app-profile-trigger"
        ref={trigger}
        aria-label={`Profile menu for ${userName}`}
        aria-expanded={open}
        aria-controls="app-profile-menu"
        onClick={() => setOpenMode(mode => mode === 'pinned' ? null : 'pinned')}
      >
        <span className="app-avatar" aria-hidden="true">{userName.charAt(0).toUpperCase()}</span>
        <span className="app-account-name">{userName}</span>
        <span className="app-profile-chevron" aria-hidden="true" />
      </button>
      <div className="app-profile-menu" id="app-profile-menu" hidden={!open}>
        <button type="button" className="app-signout" onClick={onSignOut} disabled={pending}>{pending ? 'Signing out…' : 'Sign Out'}</button>
      </div>
    </div>
  );
}
