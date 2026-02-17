"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

interface User {
  id: string;
  email: string;
}

interface Bookmark {
  id: string;
  title: string;
  url: string;
  user_id: string;
  created_at: string;
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // ✅ Get current session & listen for auth changes
  useEffect(() => {
    const getSession = async () => {
      const { data } = await supabase.auth.getSession();
      const currentUser = data.session?.user ?? null;
      setUser(currentUser ? { id: currentUser.id, email: currentUser.email! } : null);

      if (currentUser) fetchBookmarks(currentUser.id);
    };

    getSession();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser ? { id: currentUser.id, email: currentUser.email! } : null);
      if (currentUser) fetchBookmarks(currentUser.id);
      else setBookmarks([]);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  // ✅ Realtime bookmark updates
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel("realtime-bookmarks")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "bookmarks", filter: `user_id=eq.${user.id}` },
        () => fetchBookmarks(user.id)
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, [user]);

  // ✅ Fetch bookmarks
  const fetchBookmarks = async (userId: string) => {
    const { data, error } = await supabase
      .from("bookmarks")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching bookmarks:", error.message);
      return;
    }

    setBookmarks(data || []);
  };

  // ✅ Add or update bookmark
  const addOrUpdateBookmark = async () => {
    if (!title || !url || !user) {
      alert("Fill all fields");
      return;
    }

    try {
      new URL(url);
    } catch {
      alert("Enter a valid URL");
      return;
    }

    setLoading(true);

    if (editingId) {
      await supabase
        .from("bookmarks")
        .update({ title, url })
        .eq("id", editingId)
        .eq("user_id", user.id);

      setEditingId(null);
    } else {
      await supabase.from("bookmarks").insert([{ title, url, user_id: user.id }]);
    }

    setTitle("");
    setUrl("");
    setLoading(false);
    fetchBookmarks(user.id);
  };

  // ✅ Delete bookmark
  const deleteBookmark = async (id: string) => {
    if (!user) return;

    setLoading(true);
    await supabase.from("bookmarks").delete().eq("id", id).eq("user_id", user.id);
    setLoading(false);
    fetchBookmarks(user.id);
  };

  // ✅ Start editing a bookmark
  const startEdit = (bm: Bookmark) => {
    setTitle(bm.title);
    setUrl(bm.url);
    setEditingId(bm.id);
  };

  // ✅ Auth handlers
  const handleLogin = async () => {
    await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  // ✅ UI
  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center p-6">
      <div className="bg-white dark:bg-gray-800 shadow-2xl rounded-2xl p-8 w-full sm:w-full max-w-xl">

        {user ? (
          <>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
                Welcome {user.email}
              </h2>
              <button
                onClick={handleLogout}
                className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600"
              >
                Logout
              </button>
            </div>

            <div className="border-t pt-6">
              <h3 className="text-lg font-medium mb-4 text-gray-700 dark:text-gray-200">
                {editingId ? "Edit Bookmark" : "Add Bookmark"}
              </h3>

              <input
                type="text"
                placeholder="Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border p-3 rounded-lg mb-3 dark:bg-gray-700 dark:text-white"
              />

              <input
                type="text"
                placeholder="URL"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="w-full border p-3 rounded-lg mb-3 dark:bg-gray-700 dark:text-white"
              />

              <div className="flex gap-2">
                <button
                  onClick={addOrUpdateBookmark}
                  disabled={loading}
                  className={`bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 ${
                    loading ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  {loading ? "Saving..." : editingId ? "Update" : "Save"}
                </button>

                {editingId && (
                  <button
                    onClick={() => {
                      setEditingId(null);
                      setTitle("");
                      setUrl("");
                    }}
                    className="bg-gray-400 text-white px-4 py-2 rounded-lg hover:bg-gray-500"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>

            <div className="border-t mt-8 pt-6">
              <h3 className="text-lg font-medium mb-4 text-gray-700 dark:text-gray-200">
                Your Bookmarks
              </h3>

              {bookmarks.length === 0 && (
                <div className="text-center text-gray-500 dark:text-gray-400 py-6">
                  <p>No bookmarks yet 😔</p>
                  <p>Add your first bookmark using the form above!</p>
                </div>
              )}

              <div className="space-y-3">
                {bookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className="flex justify-between items-center bg-gray-50 dark:bg-gray-700 p-3 rounded-lg"
                  >
                    <a
                      href={bm.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 font-medium hover:underline"
                    >
                      {bm.title}
                    </a>

                    <div className="flex gap-2">
                      <button
                        onClick={() => startEdit(bm)}
                        className="bg-yellow-500 text-white px-3 py-1 rounded-lg hover:bg-yellow-600"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => deleteBookmark(bm.id)}
                        className="bg-red-500 text-white px-3 py-1 rounded-lg hover:bg-red-600"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-6 text-gray-800 dark:text-gray-100">
              Smart Bookmark App
            </h2>
            <button
              onClick={handleLogin}
              className="bg-blue-500 text-white px-6 py-3 rounded-xl hover:bg-blue-600"
            >
              Login with Google
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
