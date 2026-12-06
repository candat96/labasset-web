import * as React from 'react'
import { Command as CommandPrimitive } from 'cmdk'
import { SearchOutlined } from '@ant-design/icons'
import { cn } from '@/lib/utils'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'

/*
 * Danh sách lệnh/tìm kiếm (cmdk) — giữ cmdk để có điều hướng bàn phím, đổi giao diện sang kiểu antd:
 * ô tìm giống Input antd (viền, bo góc, viền xanh khi focus), mục giống option của Select antd
 * (nền nhạt khi rê/chọn bằng phím). CommandDialog là Modal antd (qua Dialog).
 * Màu lấy từ biến CSS/Tailwind sinh từ tokens.ts — không viết mã màu.
 */

function Command({ className, ...props }: React.ComponentProps<typeof CommandPrimitive>) {
  return (
    <CommandPrimitive
      data-slot="command"
      className={cn(
        'bg-card text-foreground flex h-full w-full flex-col overflow-hidden rounded-[inherit]',
        className,
      )}
      {...props}
    />
  )
}

function CommandDialog({
  title = 'Tìm lệnh',
  description = 'Gõ để tìm…',
  children,
  className,
  showCloseButton = false,
  shouldFilter = true,
  ...props
}: React.ComponentProps<typeof Dialog> & {
  title?: string
  description?: string
  className?: string
  showCloseButton?: boolean
  shouldFilter?: boolean
}) {
  return (
    <Dialog {...props}>
      <DialogContent className={cn('sm:max-w-xl', className)} showCloseButton={showCloseButton}>
        <div className="sr-only">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </div>
        <Command shouldFilter={shouldFilter} className="[&_[cmdk-item]]:py-2.5">
          {children}
        </Command>
      </DialogContent>
    </Dialog>
  )
}

function CommandInput({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div data-slot="command-input-wrapper" className="border-divider border-b p-2">
      <div
        className={cn(
          'border-input bg-card flex h-9 items-center gap-2 rounded-md border px-3 transition-colors',
          'hover:border-primary focus-within:border-primary',
          'focus-within:shadow-[0_0_0_2px_color-mix(in_srgb,var(--c-brand)_12%,transparent)]',
        )}
      >
        <SearchOutlined className="text-muted-foreground shrink-0" aria-hidden />
        <CommandPrimitive.Input
          data-slot="command-input"
          className={cn(
            'placeholder:text-muted-foreground/80 h-full w-full min-w-0 bg-transparent text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50',
            className,
          )}
          {...props}
        />
      </div>
    </div>
  )
}

function CommandList({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.List>) {
  return (
    <CommandPrimitive.List
      data-slot="command-list"
      className={cn(
        // Cuộn trong khoảng trống thật của màn hình, không cố định 300px.
        'max-h-[min(300px,var(--radix-popover-content-available-height,300px))] scroll-py-1 overflow-x-hidden overflow-y-auto p-1',
        className,
      )}
      {...props}
    />
  )
}

function CommandEmpty(props: React.ComponentProps<typeof CommandPrimitive.Empty>) {
  return (
    <CommandPrimitive.Empty
      data-slot="command-empty"
      className="text-muted-foreground py-6 text-center text-sm"
      {...props}
    />
  )
}

function CommandGroup({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Group>) {
  return (
    <CommandPrimitive.Group
      data-slot="command-group"
      className={cn(
        'text-foreground overflow-hidden [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground',
        className,
      )}
      {...props}
    />
  )
}

function CommandSeparator({
  className,
  ...props
}: React.ComponentProps<typeof CommandPrimitive.Separator>) {
  return (
    <CommandPrimitive.Separator
      data-slot="command-separator"
      className={cn('bg-divider -mx-1 my-1 h-px', className)}
      {...props}
    />
  )
}

function CommandItem({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item
      data-slot="command-item"
      className={cn(
        'relative flex cursor-pointer items-center gap-2 rounded-md px-3 py-1.5 text-sm outline-hidden select-none',
        'data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50',
        'data-[selected=true]:bg-muted',
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  )
}

function CommandShortcut({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="command-shortcut"
      className={cn('text-muted-foreground ml-auto text-xs tracking-widest', className)}
      {...props}
    />
  )
}

export {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
}
