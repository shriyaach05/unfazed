import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';

function Btn({ label, active, onClick }) {
  return (
    <button type="button" className={`chip btn-sm ${active ? 'active' : ''}`} onClick={onClick}>
      {label}
    </button>
  );
}

export default function NoteEditor({ initialHtml, onChange }) {
  const editor = useEditor({
    extensions: [StarterKit],
    content: initialHtml,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    shouldRerenderOnTransaction: true, // keeps the toolbar highlights in sync
  });

  if (!editor) return null;
  const run = () => editor.chain().focus();

  return (
    <div>
      <div className="chips">
        <Btn label="Bold" active={editor.isActive('bold')} onClick={() => run().toggleBold().run()} />
        <Btn label="Italic" active={editor.isActive('italic')} onClick={() => run().toggleItalic().run()} />
        <Btn label="Heading" active={editor.isActive('heading', { level: 3 })} onClick={() => run().toggleHeading({ level: 3 }).run()} />
        <Btn label="• List" active={editor.isActive('bulletList')} onClick={() => run().toggleBulletList().run()} />
        <Btn label="1. List" active={editor.isActive('orderedList')} onClick={() => run().toggleOrderedList().run()} />
        <Btn label="Quote" active={editor.isActive('blockquote')} onClick={() => run().toggleBlockquote().run()} />
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}