import React, { useEffect, useMemo, useRef } from "react";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import { useRte } from "./RteContext";

export type RteEditorProps = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  className?: string;
};

export const RteEditor: React.FC<RteEditorProps> = ({
  value,
  onChange,
  placeholder,
  className,
}) => {
  const quillRef = useRef<ReactQuill | null>(null);
  const { setQuill } = useRte();

  const modules = useMemo(
    () => ({
      // Disable Quill’s default toolbar (you’ll use Radix UI toolbar)
      toolbar: false,
      history: { delay: 500, maxStack: 100, userOnly: true },
      clipboard: { matchVisual: false },
    }),
    []
  );

  useEffect(() => {
    if (quillRef.current) {
      const inst = quillRef.current.getEditor();
      setQuill(inst);
      return () => setQuill(null);
    }
  }, [setQuill]);

  return (
    <div
      className={`rte-quill [&_.ql-container]:min-h-[70vh] [&_.ql-editor]:min-h-[70vh] ${className}`}
    >
      <ReactQuill
        ref={quillRef as any}
        theme="snow"
        value={value}
        onChange={onChange}
        modules={modules}
        placeholder={placeholder}
      />
    </div>
  );
};

export default RteEditor;
