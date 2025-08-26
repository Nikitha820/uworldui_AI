import React, { useState } from "react";
import RTE from "./components/RTE"; // adjust the path if different

export default function NotebookPage() {
  const [content, setContent] = useState("");

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold mb-4">My Notebook</h1>
      
      <RTE
        value={content}
        onChange={setContent}
        placeholder="Start typing your notes..."
      />

      <button
        onClick={() => console.log(content)}
        className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md"
      >
        Save
      </button>
    </div>
  );
}
