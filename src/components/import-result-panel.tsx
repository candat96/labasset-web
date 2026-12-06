import { Alert, Table } from 'antd'
import { useTranslation } from 'react-i18next'
import { importedCount, type ImportResultData, type ImportRowError } from '@/api/import-result'

/**
 * Kết quả nhập Excel hiển thị nhất quán cho mọi màn: nói rõ số dòng ĐÃ NHẬP và số
 * dòng LỖI, kèm bảng dòng lỗi để sửa rồi nhập lại. Dòng lỗi không được ghi, các
 * dòng khác đã vào hệ thống — nhập lại toàn bộ sẽ gây trùng.
 */
export function ImportResultPanel({
  result,
  className,
}: {
  result: ImportResultData
  className?: string
}) {
  const { t } = useTranslation()
  const imported = importedCount(result)
  const errorCount = result.errors.length
  return (
    <div className={className ?? 'flex flex-col gap-2'} data-testid="import-result">
      <p className="m-0 font-semibold tabular-nums">
        {errorCount > 0
          ? t('importResult.summary', { imported, errors: errorCount })
          : t('importResult.summaryClean', { imported })}
      </p>
      <p className="text-muted-foreground m-0 text-sm">
        {t('importResult.breakdown', { created: result.created, updated: result.updated })}
      </p>
      {result.createdCodes && result.createdCodes.length > 0 && (
        <p className="text-success-fg m-0 text-sm">
          {t('importResult.generatedCodes', { codes: result.createdCodes.join(', ') })}
        </p>
      )}
      {errorCount > 0 && (
        <>
          <Alert type="warning" showIcon message={t('importResult.errorsNotImported')} />
          <Table<ImportRowError & { _key: string }>
            size="small"
            bordered
            pagination={false}
            scroll={{ y: 240 }}
            rowKey="_key"
            dataSource={result.errors.map((error, index) => ({
              ...error,
              _key: `${error.row}-${index}`,
            }))}
            columns={[
              {
                title: t('importResult.row'),
                dataIndex: 'row',
                width: 72,
                className: 'tabular-nums',
              },
              {
                title: t('importResult.field'),
                dataIndex: 'field',
                width: 140,
                render: (value: string | null | undefined) => value ?? '—',
              },
              { title: t('importResult.message'), dataIndex: 'message' },
            ]}
          />
        </>
      )}
    </div>
  )
}
