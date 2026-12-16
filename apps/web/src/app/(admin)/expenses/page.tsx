import { getLocale, getTranslations } from 'next-intl/server';
import { ExchangeRatesManager } from '@/components/admin/exchange-rates-manager';
import { ExpensesManager } from '@/components/admin/expenses-manager';
import { ExpensesFilters } from '@/components/admin/expenses-filters';
import { Pagination } from '@/components/admin/pagination';
import { Alert, PageHeader } from '@/components/ui';
import type { Locale } from '@/i18n/config';
import { exchangeRatesHref, parseExchangeRateFilters } from '@/lib/exchange-rates';
import { expensesHref, parseExpenseFilters } from '@/lib/expenses';
import { totalPages } from '@/lib/pagination';
import { listActiveTeachers, listExchangeRates, listExpenses } from './data';

export const dynamic = 'force-dynamic';

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const tRates = await getTranslations('admin.exchangeRates');
  const tExpenses = await getTranslations('admin.expenses');
  const locale = (await getLocale()) as Locale;
  const params = await searchParams;
  const rateFilters = parseExchangeRateFilters(params);
  const expenseFilters = parseExpenseFilters(params);
  const [rateData, expenseData, teachersData] = await Promise.all([
    listExchangeRates(rateFilters),
    listExpenses(expenseFilters),
    listActiveTeachers(),
  ]);
  const ratePages = rateData ? totalPages(rateData.total, rateData.pageSize) : 1;
  const expensePages = expenseData ? totalPages(expenseData.total, expenseData.pageSize) : 1;

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <PageHeader
          eyebrow={tExpenses('eyebrow')}
          title={tExpenses('title')}
          description={tExpenses('description')}
        />

        <ExpensesFilters
          filters={expenseFilters}
          ratePage={rateFilters.page}
          labels={{
            status: tExpenses('filters.status'),
            statusActive: tExpenses('filters.statusActive'),
            statusVoided: tExpenses('filters.statusVoided'),
            statusAll: tExpenses('filters.statusAll'),
            category: tExpenses('filters.category'),
            categoryAll: tExpenses('filters.categoryAll'),
            filter: tExpenses('filters.filter'),
            clear: tExpenses('filters.clear'),
            categories: {
              TEACHER_PAY: tExpenses('categories.TEACHER_PAY'),
              RENT: tExpenses('categories.RENT'),
              UTILITIES: tExpenses('categories.UTILITIES'),
              EQUIPMENT: tExpenses('categories.EQUIPMENT'),
              MARKETING: tExpenses('categories.MARKETING'),
              OTHER: tExpenses('categories.OTHER'),
            },
          }}
        />

        {expenseData ? (
          <>
            <p className="text-sm text-ink-muted">
              {tExpenses('count', { total: expenseData.total })}
            </p>
            <ExpensesManager
              expenses={expenseData.expenses}
              teachers={(teachersData?.teachers ?? []).map((t) => ({
                id: t.id,
                fullName: t.fullName,
              }))}
              locale={locale}
              labels={{
                add: tExpenses('add'),
                caption: tExpenses('table.caption'),
                date: tExpenses('table.date'),
                category: tExpenses('table.category'),
                description: tExpenses('table.description'),
                amount: tExpenses('table.amount'),
                usd: tExpenses('table.usd'),
                teacher: tExpenses('table.teacher'),
                status: tExpenses('table.status'),
                active: tExpenses('table.active'),
                voided: tExpenses('table.voided'),
                edit: tExpenses('table.edit'),
                void: tExpenses('table.void'),
                voidConfirm: tExpenses('table.voidConfirm'),
                emptyTitle: tExpenses('table.emptyTitle'),
                emptyBody: tExpenses('table.emptyBody'),
                createTitle: tExpenses('form.createTitle'),
                editTitle: tExpenses('form.editTitle'),
                formCategory: tExpenses('form.category'),
                formDescription: tExpenses('form.description'),
                formDate: tExpenses('form.date'),
                formTeacher: tExpenses('form.teacher'),
                teacherNone: tExpenses('form.teacherNone'),
                notes: tExpenses('form.notes'),
                formAmount: tExpenses('form.amount'),
                currency: tExpenses('form.currency'),
                lbpPerUsd: tExpenses('form.lbpPerUsd'),
                save: tExpenses('form.save'),
                saving: tExpenses('form.saving'),
                cancel: tExpenses('form.cancel'),
                createSuccess: tExpenses('form.createSuccess'),
                updateSuccess: tExpenses('form.updateSuccess'),
                voidSuccess: tExpenses('form.voidSuccess'),
                saveError: tExpenses('form.saveError'),
                voidError: tExpenses('form.voidError'),
                categories: {
                  TEACHER_PAY: tExpenses('categories.TEACHER_PAY'),
                  RENT: tExpenses('categories.RENT'),
                  UTILITIES: tExpenses('categories.UTILITIES'),
                  EQUIPMENT: tExpenses('categories.EQUIPMENT'),
                  MARKETING: tExpenses('categories.MARKETING'),
                  OTHER: tExpenses('categories.OTHER'),
                },
                currencies: { USD: tExpenses('currencies.USD'), LBP: tExpenses('currencies.LBP') },
              }}
            />
            <Pagination
              page={expenseData.page}
              pages={expensePages}
              label={tExpenses('pageOf', { page: expenseData.page, pages: expensePages })}
              previous={tExpenses('previous')}
              next={tExpenses('next')}
              hrefForPage={(page) => expensesHref(expenseFilters, page)}
            />
          </>
        ) : (
          <Alert tone="danger">{tExpenses('loadError')}</Alert>
        )}
      </section>

      <section className="space-y-4">
        <PageHeader
          eyebrow={tRates('eyebrow')}
          title={tRates('title')}
          description={tRates('description')}
        />

        {rateData ? (
          <>
            <p className="text-sm text-ink-muted">{tRates('count', { total: rateData.total })}</p>
            <ExchangeRatesManager
              rates={rateData.rates}
              locale={locale}
              labels={{
                add: tRates('add'),
                caption: tRates('table.caption'),
                date: tRates('table.date'),
                rate: tRates('table.rate'),
                updated: tRates('table.updated'),
                edit: tRates('table.edit'),
                emptyTitle: tRates('table.emptyTitle'),
                emptyBody: tRates('table.emptyBody'),
                createTitle: tRates('form.createTitle'),
                editTitle: tRates('form.editTitle'),
                effectiveDate: tRates('form.effectiveDate'),
                lbpPerUsd: tRates('form.lbpPerUsd'),
                save: tRates('form.save'),
                saving: tRates('form.saving'),
                cancel: tRates('form.cancel'),
                createSuccess: tRates('form.createSuccess'),
                updateSuccess: tRates('form.updateSuccess'),
                saveError: tRates('form.saveError'),
                duplicateDate: tRates('form.duplicateDate'),
                invalidDate: tRates('form.invalidDate'),
              }}
            />
            <Pagination
              page={rateData.page}
              pages={ratePages}
              label={tRates('pageOf', { page: rateData.page, pages: ratePages })}
              previous={tRates('previous')}
              next={tRates('next')}
              hrefForPage={(page) => exchangeRatesHref(page, expenseFilters)}
            />
          </>
        ) : (
          <Alert tone="danger">{tRates('loadError')}</Alert>
        )}
      </section>
    </div>
  );
}
