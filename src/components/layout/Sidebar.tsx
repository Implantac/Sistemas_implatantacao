import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Activity,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import type { User } from '../../types';
import { getUserRoleDescription, getUserRoleLabel } from '../../utils/userRoles';
import { getMenuItemsForTenant, isSectionId, type MenuItem, type SectionId } from './menu.config';

interface SidebarProps {
  activeSection: SectionId;
  onSectionChange: (section: SectionId) => void;
  isOpen: boolean;
  onClose: () => void;
  collapsed: boolean;
  userRole?: User['role'];
  tenantPermissions?: string[];
}

const EXPANDED_GROUPS_STORAGE_KEY = 'sidebarExpandedGroups';

const findParentGroups = (items: MenuItem[], targetId: string, trail: string[] = []): string[] => {
  for (const item of items) {
    if (item.id === targetId) {
      return trail;
    }

    if (item.children?.length) {
      const foundTrail = findParentGroups(item.children, targetId, [...trail, item.id]);
      if (foundTrail.length) {
        return foundTrail;
      }
    }
  }

  return [];
};

const flattenMenuItems = (items: MenuItem[]): MenuItem[] =>
  items.flatMap((item) => (item.children?.length ? flattenMenuItems(item.children) : [item]));

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSectionChange,
  isOpen,
  onClose,
  collapsed,
  userRole = 'trainee',
  tenantPermissions
}) => {
  const { showInfo } = useToast();
  const menuItems = useMemo(
    () => getMenuItemsForTenant(userRole, tenantPermissions),
    [tenantPermissions, userRole]
  );
  const collapsedMenuItems = useMemo(() => flattenMenuItems(menuItems), [menuItems]);
  const visibleMenuItems = collapsed ? collapsedMenuItems : menuItems;
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
  const navRef = useRef<HTMLElement | null>(null);

  const getDefaultExpandedGroups = (items: MenuItem[]) =>
    items.filter((item) => item.children?.length).map((item) => item.id);

  const hasActiveChild = (item: MenuItem): boolean => {
    if (!item.children?.length) {
      return false;
    }

    return item.children.some((child) => child.id === activeSection || hasActiveChild(child));
  };

  useEffect(() => {
    const validGroups = new Set(getDefaultExpandedGroups(menuItems));
    const savedGroups = localStorage.getItem(EXPANDED_GROUPS_STORAGE_KEY);

    if (!savedGroups) {
      setExpandedGroups([...validGroups]);
      return;
    }

    try {
      const parsed = JSON.parse(savedGroups) as string[];
      const sanitized = parsed.filter((groupId) => validGroups.has(groupId));
      setExpandedGroups(sanitized.length ? sanitized : [...validGroups]);
    } catch {
      setExpandedGroups([...validGroups]);
    }
  }, [menuItems]);

  useEffect(() => {
    localStorage.setItem(EXPANDED_GROUPS_STORAGE_KEY, JSON.stringify(expandedGroups));
  }, [expandedGroups]);

  useEffect(() => {
    const parentGroups = findParentGroups(menuItems, activeSection);
    if (!parentGroups.length) {
      return;
    }

    setExpandedGroups((previous) => Array.from(new Set([...previous, ...parentGroups])));
  }, [activeSection, menuItems]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  const handleMenuClick = (itemId: string, itemLabel: string) => {
    if (!isSectionId(itemId)) {
      return;
    }

    onSectionChange(itemId);
    showInfo('Navegação', `Acessando ${itemLabel}...`);
    
    // Auto-close sidebar on mobile after navigation
    if (window.innerWidth < 992) {
      setTimeout(() => onClose(), 300);
    }
  };

  const handleGroupToggle = (groupId: string) => {
    setExpandedGroups((previous) =>
      previous.includes(groupId)
        ? previous.filter((id) => id !== groupId)
        : [...previous, groupId]
    );
  };

  const handleMenuItemKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    item: MenuItem,
    hasChildren: boolean,
    isGroupExpanded: boolean,
    parentGroupId?: string
  ) => {
    const menuButtons = navRef.current
      ? Array.from(navRef.current.querySelectorAll<HTMLButtonElement>('button.sidebar-item'))
      : [];

    const currentIndex = menuButtons.indexOf(event.currentTarget);
    const focusByIndex = (index: number) => {
      if (index >= 0 && index < menuButtons.length) {
        menuButtons[index].focus();
      }
    };

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusByIndex(Math.min(currentIndex + 1, menuButtons.length - 1));
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusByIndex(Math.max(currentIndex - 1, 0));
      return;
    }

    if (event.key === 'Home') {
      event.preventDefault();
      focusByIndex(0);
      return;
    }

    if (event.key === 'End') {
      event.preventDefault();
      focusByIndex(menuButtons.length - 1);
      return;
    }

    if (event.key === 'ArrowRight' && hasChildren && !collapsed) {
      event.preventDefault();

      if (!isGroupExpanded) {
        handleGroupToggle(item.id);
        return;
      }

      const firstChildButton = menuButtons.find((button) => button.dataset.parentGroup === item.id);
      firstChildButton?.focus();
      return;
    }

    if (event.key === 'ArrowLeft' && !collapsed) {
      event.preventDefault();

      if (hasChildren && isGroupExpanded) {
        handleGroupToggle(item.id);
        return;
      }

      if (parentGroupId) {
        const parentButton = menuButtons.find((button) => button.dataset.itemId === parentGroupId);
        parentButton?.focus();
      }
    }
  };

  const renderMenuItem = (item: MenuItem, level = 0, parentGroupId?: string) => {
    const Icon = item.icon;
    const hasChildren = Boolean(item.children?.length);
    const isGroupExpanded = hasChildren && expandedGroups.includes(item.id);
    const isActive = activeSection === item.id || hasActiveChild(item);
    const isNested = level > 0;

    return (
      <div key={item.id} className={`sidebar-item-wrapper level-${level}`}>
        <button
          type="button"
          onClick={() => (hasChildren ? handleGroupToggle(item.id) : handleMenuClick(item.id, item.label))}
          onKeyDown={(event) => handleMenuItemKeyDown(event, item, hasChildren, isGroupExpanded, parentGroupId)}
          title={collapsed ? item.label : undefined}
          data-tooltip={collapsed ? item.label : undefined}
          data-item-id={item.id}
          data-parent-group={parentGroupId || ''}
          aria-label={item.label}
          aria-current={!hasChildren && activeSection === item.id ? 'page' : undefined}
          aria-expanded={hasChildren ? isGroupExpanded : undefined}
          aria-controls={hasChildren ? `sidebar-group-${item.id}` : undefined}
          className={`
            sidebar-item group
            ${isActive ? 'is-active' : ''}
            ${hasChildren ? 'is-group' : ''}
            ${isNested ? 'is-nested' : ''}
            ${collapsed ? 'is-collapsed' : ''}
          `}
        >
          <div className="sidebar-item-main">
            <Icon size={20} className="sidebar-item-icon" />
            <span className="sidebar-item-label">{item.label}</span>
          </div>
          <div className="sidebar-item-meta">
            {item.badge ? (
              <span className="sidebar-item-badge">{item.badge}</span>
            ) : null}
            {hasChildren && !collapsed ? (
              <ChevronDown size={16} className={`sidebar-item-chevron ${isGroupExpanded ? 'is-expanded' : ''}`} />
            ) : (
              <ChevronRight size={16} className="sidebar-item-chevron" />
            )}
          </div>
        </button>

        {hasChildren && !collapsed && isGroupExpanded ? (
          <div className="sidebar-submenu" id={`sidebar-group-${item.id}`}>
            {item.children?.map((child) => renderMenuItem(child, level + 1, item.id))}
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="sidebar-overlay"
          onClick={onClose}
        />
      )}
      
      {/* Sidebar */}
      <aside
        id="sidebar"
        aria-label="Menu principal"
        className={`sidebar ${collapsed ? 'is-collapsed' : 'is-expanded'} ${isOpen ? 'is-open' : ''}`}
      >
        <div className="sidebar-mobile-header">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-lg">USE</span>
              </div>
              <h2 className="text-lg font-bold text-white">USE Sistemas</h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition-all duration-300 text-white hover:scale-110"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="sidebar-brand">
          <div className="sidebar-brand-logo">USE</div>
          <div className="sidebar-brand-copy">
            <strong>USE Sistemas</strong>
            <span>ERP Implantacao</span>
          </div>
        </div>

        <nav ref={navRef} className="sidebar-nav" aria-label="Navegação principal ERP">
          {/* User Role Badge */}
          {!collapsed && (
            <div className="mb-8 p-5 bg-gradient-to-r from-accent/10 via-accent/5 to-transparent rounded-2xl border border-accent/20 shadow-lg animate-slideInFromLeft relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-accent/5 to-transparent opacity-50"></div>
              <div className="relative z-10">
              <div className="flex items-center space-x-2">
                <Activity size={18} className="text-accent animate-pulse" />
                <span className="text-base font-bold text-primary dark:text-white">
                  {getUserRoleLabel(userRole)}
                </span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 font-medium">
                {getUserRoleDescription(userRole)}
              </p>
              </div>
            </div>
          )}

          <div className="sidebar-menu">
            {visibleMenuItems.map((item) => renderMenuItem(item))}
          </div>

        </nav>
      </aside>
    </>
  );
};

export default Sidebar;
