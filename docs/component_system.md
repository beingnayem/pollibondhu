# Reusable Component System Specification
## Project: PolliBondhu (পল্লীবন্ধু) - Digital Union Parishad Platform

This document defines the architecture, responsibilities, and TypeScript contracts for the PolliBondhu frontend reusable component system. Components are structured hierarchically to enforce consistency and prevent styling duplication.

---

## 1. Component Hierarchy Overview

The UI system separates components into four distinct architectural layers:

```
  [Primitive Layer]  → Atomic inputs, tags, and icons (No business dependencies).
         ↓
  [Composite Layer]  → Aggregated primitives (Tables, search bars, stat displays).
         ↓
  [Layout Layer]     → Page layouts, sidebars, headers (Viewport scaffolding).
         ↓
  [Feature Layer]    → Specialized containers (Timelines, post cards, QR certificates).
```

---

## 2. Primitive Components

These are basic, atomic components that do not fetch data or manage complex business contexts. They are styled purely using global CSS tokens.

### 2.1. Button
*   **Responsibilities**: Handles user click interactions with hover elevation, focus rings, disabled states, and loading indicators.
*   **Props Contract**:
    ```typescript
    interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
      variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
      size?: 'sm' | 'md' | 'lg';
      isLoading?: boolean;
      icon?: React.ReactNode;
      iconPosition?: 'left' | 'right';
    }
    ```
*   **Token Mapping**: Primary uses `--primary`, Secondary uses `--primary-light` and `--primary` outlines. Transitions consume `--transition-fast`.

### 2.2. Input
*   **Responsibilities**: Renders text, number, telephone, or date fields with built-in styling for focus rings and validation errors.
*   **Props Contract**:
    ```typescript
    interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
      label?: string;
      error?: string;
      icon?: React.ReactNode;
    }
    ```
*   **Token Mapping**: Consumes `--font-sans`, borders focus via `--primary` and `--shadow-glow`.

### 2.3. Select
*   **Responsibilities**: Renders a custom dropdown selector with consistent border focus and select values.
*   **Props Contract**:
    ```typescript
    interface Option {
      value: string | number;
      label: string;
    }
    interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
      label?: string;
      options: Option[];
      error?: string;
    }
    ```

### 2.4. Checkbox
*   **Responsibilities**: Renders standard binary selection boxes with accessible 48px touch guidelines.
*   **Props Contract**:
    ```typescript
    interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
      label: string;
      error?: string;
    }
    ```

### 2.5. Radio
*   **Responsibilities**: Renders group choices where only one item can be selected.
*   **Props Contract**:
    ```typescript
    interface RadioOption {
      value: string;
      label: string;
    }
    interface RadioGroupProps {
      name: string;
      options: RadioOption[];
      selectedValue: string;
      onChange: (value: string) => void;
      label?: string;
      error?: string;
    }
    ```

### 2.6. Badge
*   **Responsibilities**: Shows pill-shaped indicators for classifications or numbers.
*   **Props Contract**:
    ```typescript
    interface BadgeProps {
      children: React.ReactNode;
      variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
    }
    ```
*   **Token Mapping**: Success uses `--color-success`, Warning uses `--color-warning`.

### 2.7. Icon
*   **Responsibilities**: Wraps Lucide svg vectors with standard size and coloring rules.
*   **Props Contract**:
    ```typescript
    interface IconProps {
      name: string; // Lucide icon mapping name
      size?: number | string;
      color?: string;
      className?: string;
    }
    ```

---

## 3. Composite Components

These components are created by grouping primitive elements. They handle complex client state (like typing, pagination, and sorting) but are kept independent of backend routes or business models.

### 3.1. SearchBar
*   **Responsibilities**: Renders a search input field with an attached search icon, clear button, and debounce triggers.
*   **Props Contract**:
    ```typescript
    interface SearchBarProps {
      placeholder?: string;
      onSearch: (query: string) => void;
      debounceTime?: number;
    }
    ```

### 3.2. FilterBar
*   **Responsibilities**: Displays a horizontal or vertical list of dropdown selectors and active filter tag chips.
*   **Props Contract**:
    ```typescript
    interface FilterOption {
      key: string;
      label: string;
      options: { value: string; label: string }[];
    }
    interface FilterBarProps {
      filters: FilterOption[];
      activeFilters: Record<string, string>;
      onChange: (key: string, value: string) => void;
      onClearAll: () => void;
    }
    ```

### 3.3. FormSection
*   **Responsibilities**: Groups related inputs under a styled header and helper descriptions (used to break up long dynamic forms).
*   **Props Contract**:
    ```typescript
    interface FormSectionProps {
      title: string;
      description?: string;
      children: React.ReactNode;
    }
    ```

### 3.4. StatCard
*   **Responsibilities**: Displays aggregate dashboard metrics containing values, change indicators, and visual support icons.
*   **Props Contract**:
    ```typescript
    interface StatCardProps {
      title: string;
      value: string | number;
      changePercentage?: number; // positive = green, negative = red
      icon: React.ReactNode;
    }
    ```

### 3.5. DataTable
*   **Responsibilities**: Displays tabular data with support for column sorting, pagination headers, and loading screens.
*   **Props Contract**:
    ```typescript
    interface Column<T> {
      header: string;
      accessor: keyof T | ((row: T) => React.ReactNode);
      isSortable?: boolean;
    }
    interface DataTableProps<T> {
      columns: Column<T>[];
      data: T[];
      isLoading?: boolean;
      currentPage?: number;
      totalPages?: number;
      onPageChange?: (page: number) => void;
      onSort?: (columnKey: string, direction: 'asc' | 'desc') => void;
    }
    ```

### 3.6. StatusBadge
*   **Responsibilities**: Renders custom states (e.g. `Payment Verification Pending`, `Awaiting Signature`) by mapping workflow statuses directly to the correct semantic badge colors.
*   **Props Contract**:
    ```typescript
    interface StatusBadgeProps {
      status: string; // Resolves through status mapping
    }
    ```

### 3.7. EmptyState
*   **Responsibilities**: Displays a screen-centered vector icon, placeholder title, and action button when a query returns no data.
*   **Props Contract**:
    ```typescript
    interface EmptyStateProps {
      title: string;
      description: string;
      actionButton?: {
        label: string;
        onClick: () => void;
      };
    }
    ```

### 3.8. ErrorState
*   **Responsibilities**: Displays error alerts (e.g. when database fetches fail) with retry options.
*   **Props Contract**:
    ```typescript
    interface ErrorStateProps {
      message?: string;
      onRetry?: () => void;
    }
    ```

---

## 4. Layout Components

These scaffolding elements define the viewport grid structure and navigation frames.

### 4.1. PageLayout
*   **Responsibilities**: Generates standard margins, responsive container boundaries, and breadcrumb header sections.
*   **Props Contract**:
    ```typescript
    interface PageLayoutProps {
      title: string;
      breadcrumbs?: { label: string; path: string }[];
      actions?: React.ReactNode;
      children: React.ReactNode;
    }
    ```

### 4.2. CitizenLayout
*   **Responsibilities**: Core layout for citizens containing the public header, simple navigation bar, mobile menu, and main content area.
*   **Props Contract**:
    ```typescript
    interface CitizenLayoutProps {
      children: React.ReactNode;
    }
    ```

### 4.3. AdminLayout
*   **Responsibilities**: Viewport scaffold for administrators containing a collapsible sidebar navigation panel, action header, and scrollable work pane.
*   **Props Contract**:
    ```typescript
    interface AdminLayoutProps {
      children: React.ReactNode;
    }
    ```

### 4.4. Sidebar
*   **Responsibilities**: Renders the vertical staff navigation panel, highlight active routing states, and support toggle folding.
*   **Props Contract**:
    ```typescript
    interface SidebarItem {
      label: string;
      path: string;
      icon: React.ReactNode;
      allowedRoles?: string[];
    }
    interface SidebarProps {
      items: SidebarItem[];
      isCollapsed: boolean;
      onToggleCollapse: () => void;
    }
    ```

### 4.5. Header
*   **Responsibilities**: Top bar containing logo, user profile status indicator, notifications badge bell, and theme switch.
*   **Props Contract**:
    ```typescript
    interface HeaderProps {
      showMenuToggle?: boolean;
      onMenuToggle?: () => void;
    }
    ```

---

## 5. Feature-Specific Components

These components are coupled to PolliBondhu domain models (e.g. posts, applications, payments) but are kept reusable across different citizen or admin modules.

### 5.1. PostCard
*   **Responsibilities**: Displays a Shomaj board thread with the author’s name, creation timestamp, ward label, message content, delete icon (optional), and comment section toggle.
*   **Props Contract**:
    ```typescript
    interface Post {
      id: string;
      authorName: string;
      wardNumber: number;
      content: string;
      createdAt: string;
      isAnonymous?: boolean;
    }
    interface PostCardProps {
      post: Post;
      onDelete?: (id: string) => void;
      onCommentSubmit?: (postId: string, text: string) => void;
    }
    ```

### 5.2. ApplicationTimeline
*   **Responsibilities**: Displays a step-by-step progress tracking workflow showing dates and approval logs.
*   **Props Contract**:
    ```typescript
    interface TimelineStep {
      status: string;
      label: string;
      completedAt?: string;
      comment?: string;
      isActive: boolean;
      isError?: boolean;
    }
    interface ApplicationTimelineProps {
      steps: TimelineStep[];
    }
    ```

### 5.3. PaymentCard
*   **Responsibilities**: Renders manual MFS transaction payment details (amount, provider, TXID, screenshot upload preview) inside citizen consoles or admin verification panels.
*   **Props Contract**:
    ```typescript
    interface PaymentDetail {
      txid: string;
      amount: number;
      provider: 'bKash' | 'Nagad';
      screenshotUrl?: string;
      status: 'Pending' | 'Approved' | 'Rejected';
    }
    interface PaymentCardProps {
      payment: PaymentDetail;
      onVerify?: (isApproved: boolean, reason?: string) => void;
      isAdminView?: boolean;
    }
    ```

### 5.4. CertificateCard
*   **Responsibilities**: Shows issued digital documents with options to download the PDF, preview details, and generate QR verification codes.
*   **Props Contract**:
    ```typescript
    interface CertificateCardProps {
      certificateId: string;
      serviceName: string;
      issuedDate: string;
      downloadUrl: string;
    }
    ```
