"use client";

import { useEffect, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import CustomSelect from "./CustomSelect";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import Underline from "@tiptap/extension-underline";
import {
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  List,
  ListOrdered,
  Redo2,
  Sigma,
  Underline as UnderlineIcon,
  Undo2,
} from "lucide-react";

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  language?: "auto" | "ar";
};

export default function RichTextEditor({ value, onChange, placeholder = "Tulis soal...", language = "auto" }: Props) {
  const [direction, setDirection] = useState<"ltr" | "rtl">(language === "ar" ? "rtl" : "ltr");
  const [fontFamily, setFontFamily] = useState<"default" | "amiri" | "quran">(language === "ar" ? "quran" : "default");
  const [fontSize, setFontSize] = useState(16);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({ placeholder }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class: "rich-text-editor min-h-36 px-4 py-3 text-[15px] leading-7 text-slate-900 outline-none",
        dir: language === "ar" ? "rtl" : "ltr",
        lang: language === "ar" ? "ar" : "id",
      },
    },
    onUpdate: ({ editor: current }) => onChange(current.getHTML()),
  });

  useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    if (value !== current) editor.commands.setContent(value || "", { emitUpdate: false });
  }, [value, editor]);

  useEffect(() => {
    if (!editor) return;
    editor.view.dom.setAttribute("dir", direction);
    editor.view.dom.setAttribute("lang", direction === "rtl" ? "ar" : "id");
    editor.view.dom.classList.toggle("rtl-arab", direction === "rtl");
    editor.view.dom.style.fontFamily = fontFamily === "quran"
      ? "var(--font-quran), var(--font-amiri), serif"
      : fontFamily === "amiri"
        ? "var(--font-amiri), serif"
        : "ui-sans-serif, system-ui, sans-serif";
    editor.view.dom.style.fontSize = `${fontSize}px`;
  }, [direction, fontFamily, fontSize, editor]);

  if (!editor) return <div className="min-h-36 animate-pulse rounded-lg bg-slate-50" />;

  const buttonClass = (active = false) =>
    `grid h-8 w-8 place-items-center rounded-md border transition ${active ? "border-teal-200 bg-teal-50 text-teal-800" : "border-transparent text-slate-500 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-900"}`;

  function insertEquation() {
    if (!editor) return;
    const equation = window.prompt("Masukkan rumus LaTeX, misalnya: x^2 + y^2 = r^2");
    if (!equation) return;
    editor.chain().focus().insertContent(` <span data-math="latex">\\(${equation}\\)</span> `).run();
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center gap-1 rounded-t-xl border-b border-slate-200 bg-slate-50/80 p-2">
        <CustomSelect
          ariaLabel="Font teks"
          className="w-[118px]"
          buttonClassName="h-8 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-bold text-slate-700"
          options={[
            { value: "default", label: "Sans" },
            { value: "amiri", label: "Amiri" },
            { value: "quran", label: "Amiri Quran" },
          ]}
          value={fontFamily}
          onChange={(val) => setFontFamily(val as "default" | "amiri" | "quran")}
        />
        <CustomSelect
          ariaLabel="Ukuran teks"
          className="w-[74px]"
          buttonClassName="h-8 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-bold text-slate-700"
          options={[14, 16, 18, 20, 22, 24, 28].map((size) => ({
            value: String(size),
            label: `${size}px`,
          }))}
          value={String(fontSize)}
          onChange={(val) => setFontSize(Number(val))}
        />
        <div className="mx-1 h-5 w-px bg-slate-200" />
        <button type="button" title="Tebal" className={buttonClass(editor.isActive("bold"))} onClick={() => editor.chain().focus().toggleBold().run()}><Bold className="h-4 w-4" /></button>
        <button type="button" title="Miring" className={buttonClass(editor.isActive("italic"))} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic className="h-4 w-4" /></button>
        <button type="button" title="Garis bawah" className={buttonClass(editor.isActive("underline"))} onClick={() => editor.chain().focus().toggleUnderline().run()}><UnderlineIcon className="h-4 w-4" /></button>
        <div className="mx-1 h-5 w-px bg-slate-200" />
        <button type="button" title="Arah kiri-ke-kanan" className={buttonClass(direction === "ltr")} onClick={() => { setDirection("ltr"); editor.chain().focus().setTextAlign("left").run(); }}><AlignLeft className="h-4 w-4" /></button>
        <button type="button" title="Arah kanan-ke-kiri / Arab" className={buttonClass(direction === "rtl")} onClick={() => { setDirection("rtl"); editor.chain().focus().setTextAlign("right").run(); setFontFamily("quran"); }}><AlignRight className="h-4 w-4" /></button>
        <button type="button" title="Daftar" className={buttonClass(editor.isActive("bulletList"))} onClick={() => editor.chain().focus().toggleBulletList().run()}><List className="h-4 w-4" /></button>
        <button type="button" title="Daftar bernomor" className={buttonClass(editor.isActive("orderedList"))} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered className="h-4 w-4" /></button>
        <button type="button" title="Rumus matematika" className={buttonClass()} onClick={insertEquation}><Sigma className="h-4 w-4" /></button>
        <div className="mx-1 h-5 w-px bg-slate-200" />
        <button type="button" title="Undo" className={buttonClass()} onClick={() => editor.chain().focus().undo().run()}><Undo2 className="h-4 w-4" /></button>
        <button type="button" title="Redo" className={buttonClass()} onClick={() => editor.chain().focus().redo().run()}><Redo2 className="h-4 w-4" /></button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
