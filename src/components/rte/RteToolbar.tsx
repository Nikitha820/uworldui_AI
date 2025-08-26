import React from 'react';
import * as Select from '@radix-ui/react-select';
import { useRte } from './RteContext';

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean };

const TbButton: React.FC<ButtonProps> = ({ active, className = '', children, ...rest }) => (
  <button
    type="button"
    className={[
      'inline-flex items-center justify-center h-8 px-2 rounded border text-sm',
      'border-[rgb(var(--border))]/40 text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))]',
      'hover:bg-[rgb(var(--surface))] focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--primary))]/40',
      active ? 'bg-[rgb(var(--surface))] text-[rgb(var(--fg))]' : '',
      className,
    ].join(' ')}
    {...rest}
  >
    {children}
  </button>
);

const RteSelect: React.FC<{
  value: string;
  onValueChange: (v: string) => void;
  items: { label: string; value: string }[];
  className?: string;
}> = ({ value, onValueChange, items, className }) => (
  <Select.Root value={value} onValueChange={onValueChange}>
    <Select.Trigger
      className={[
        'inline-flex items-center justify-between h-8 min-w-[120px] rounded border px-2 text-sm',
        'border-[rgb(var(--border))]/40 text-[rgb(var(--muted))] hover:text-[rgb(var(--fg))]',
        'hover:bg-[rgb(var(--surface))] focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--primary))]/40',
        className || '',
      ].join(' ')}
      aria-label="Select"
    >
      <Select.Value />
    </Select.Trigger>
    <Select.Portal>
      <Select.Content className="rounded border bg-white shadow text-sm">
        <Select.Viewport>
          {items.map((it) => (
            <Select.Item key={it.value} value={it.value} className="px-3 py-1.5 cursor-pointer hover:bg-gray-100">
              <Select.ItemText>{it.label}</Select.ItemText>
            </Select.Item>
          ))}
        </Select.Viewport>
      </Select.Content>
    </Select.Portal>
  </Select.Root>
);

export const RteToolbar: React.FC = () => {
  const { quill } = useRte();

  const fmt = (name: string, value: any) => {
    if (!quill) return;
    quill.focus();
    const range = quill.getSelection(true);
    if (!range) return;
    quill.format(name as any, value);
  };

  const toggleInline = (name: 'bold' | 'italic' | 'underline' | 'strike') => {
    if (!quill) return;
    const range = quill.getSelection(true);
    if (!range) return;
    const current = quill.getFormat(range)[name];
    fmt(name, !current);
  };

  const setHeader = (level: 0 | 1 | 2) => {
    fmt('header', level === 0 ? false : level);
  };

  const setSize = (v: 'small' | 'normal' | 'large' | 'huge') => {
    fmt('size', v === 'normal' ? false : v);
  };

  const setAlign = (v: '' | 'center' | 'right' | 'justify') => {
    fmt('align', v === '' ? false : v);
  };

  const list = (v: 'bullet' | 'ordered') => fmt('list', v);
  const indent = (dir: '+1' | '-1') => fmt('indent', dir);
  const undo = () => quill?.history.undo();
  const redo = () => quill?.history.redo();

  const formats = [
    { label: 'Normal', value: 'normal' },
    { label: 'Heading 1', value: 'h1' },
    { label: 'Heading 2', value: 'h2' },
  ];

  const sizes = [
    { label: 'Small', value: 'small' },
    { label: 'Normal', value: 'normal' },
    { label: 'Large', value: 'large' },
    { label: 'Huge', value: 'huge' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <RteSelect
        value="normal"
        onValueChange={(v) => setHeader(v === 'h1' ? 1 : v === 'h2' ? 2 : 0)}
        items={formats}
      />
      <RteSelect value="normal" onValueChange={(v) => setSize(v as any)} items={sizes} />

      <div className="flex items-center gap-1">
        <TbButton onClick={() => toggleInline('bold')}>B</TbButton>
        <TbButton onClick={() => toggleInline('italic')}>I</TbButton>
        <TbButton onClick={() => toggleInline('underline')}>U</TbButton>
        <TbButton onClick={() => toggleInline('strike')}>S</TbButton>
      </div>

      <div className="flex items-center gap-1">
        <TbButton onClick={() => list('bullet')}>•</TbButton>
        <TbButton onClick={() => list('ordered')}>1.</TbButton>
      </div>

      <div className="flex items-center gap-1">
        <TbButton onClick={() => setAlign('')}>≡</TbButton>
        <TbButton onClick={() => setAlign('center')}>=</TbButton>
        <TbButton onClick={() => setAlign('right')}>==</TbButton>
        <TbButton onClick={() => setAlign('justify')}>≣</TbButton>
      </div>

      <div className="flex items-center gap-1">
        <TbButton onClick={undo}>⟲</TbButton>
        <TbButton onClick={redo}>⟳</TbButton>
        <TbButton onClick={() => indent('-1')}>⇤</TbButton>
        <TbButton onClick={() => indent('+1')}>⇥</TbButton>
      </div>
    </div>
  );
};

export default RteToolbar;
