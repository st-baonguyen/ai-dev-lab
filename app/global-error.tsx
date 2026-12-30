'use client';

import { useEffect } from 'react';
import { Button } from '@/shared/components/ui/Button';
import './globals.css';

type GlobalErrorProps = {
  error: unknown;
  retry: () => void;
};

export default function GlobalError({ error, retry }: GlobalErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="vi" className="h-full font-[system-ui] antialiased">
      <body className="flex min-h-full flex-col items-center justify-center gap-6 px-4 text-center">
        <title>Quiz</title>
        <div role="alert" className="flex flex-col gap-2">
          <p>Có lỗi xảy ra. Vui lòng thử lại.</p>
          <p lang="en">Something went wrong. Please try again.</p>
          <p lang="ko">문제가 발생했습니다. 다시 시도해 주세요.</p>
        </div>
        <Button onClick={() => retry()}>
          <span>Thử lại</span>
          <span aria-hidden="true">·</span>
          <span lang="en">Try again</span>
          <span aria-hidden="true">·</span>
          <span lang="ko">다시 시도</span>
        </Button>
      </body>
    </html>
  );
}
