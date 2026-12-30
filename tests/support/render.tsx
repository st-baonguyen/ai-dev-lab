import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type Locale, NextIntlClientProvider } from 'next-intl';
import { Component, type ReactNode } from 'react';
import { ToastProvider } from '@/core/contexts/ToastContext';
import en from '@/core/i18n/messages/en.json';
import ko from '@/core/i18n/messages/ko.json';
import vi from '@/core/i18n/messages/vi.json';

const MESSAGES = { vi, en, ko };

export function renderUi(ui: ReactNode, locale: Locale = 'vi') {
  const user = userEvent.setup();
  const view = render(ui, {
    wrapper: ({ children }) => (
      <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]}>
        <ToastProvider>{children}</ToastProvider>
      </NextIntlClientProvider>
    ),
  });
  return { user, ...view };
}

type CatchErrorProps = {
  onError: (error: unknown) => void;
  children: ReactNode;
};

// Stands in for the boundary with which Next.js follows a redirect.
export class CatchError extends Component<
  CatchErrorProps,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    this.props.onError(error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
