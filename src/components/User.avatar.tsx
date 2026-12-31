import { useState } from "react";
import { auth } from "../firebase"; // pastikan path sudah benar
import { signOut, type User } from "firebase/auth"; // jika pakai firebase auth
import React from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { DeleteAccountDialog } from "./DeleteAccountDialog";

export default function UserAvatar() {
	const [showPopup, setShowPopup] = useState(false);
	// Disimpan di state: dialog tetap tampil setelah akunnya terhapus
	const [userToDelete, setUserToDelete] = useState<User | null>(null);

	const handleToggle = () => setShowPopup(!showPopup);
	const handleClose = () => setShowPopup(false);

	// Fungsi sign out
	const handleSignOut = async () => {
		await signOut(auth);
		setShowPopup(false);
	};

	return (
		<>
			{/* Avatar pojok kiri atas */}
			<div className="absolute top-0 left-0 z-50 p-4">
				{auth.currentUser ? (
					<div className="relative">
						<button onClick={handleToggle} className="flex items-center gap-2">
							{/* Avatar */}
							{auth.currentUser.photoURL ? (
								<img
									src={auth.currentUser.photoURL}
									alt="avatar"
									className="w-8 h-8 rounded-full border dark:border-neutral-700"
								/>
							) : (
								<div className="w-8 h-8 rounded-full bg-indigo-200 dark:bg-indigo-900/50 flex items-center justify-center text-indigo-700 dark:text-indigo-300 font-bold ">
									{auth.currentUser.displayName
										? auth.currentUser.displayName[0].toUpperCase()
										: auth.currentUser.email
										? auth.currentUser.email[0].toUpperCase()
										: "U"}
								</div>
							)}

							{/* Nama hanya muncul di desktop */}
							<span className="hidden sm:inline text-sm font-medium text-gray-700 dark:text-neutral-300" >
								{auth.currentUser.displayName || auth.currentUser.email}
							</span>
						</button>

						{/* Popup user info */}
						{showPopup && (
							<>
								{/* Klik di luar untuk tutup */}
								<div
									className="fixed inset-0 z-40 




"
									onClick={handleClose}
								></div>

								<div className="absolute  mt-2 left-0 bg-gray-50 dark:bg-neutral-800 shadow-lg rounded-lg border border-gray-300 dark:border-neutral-700 p-4 pb-5 z-50 w-70 text-sm transition-colors">
									<div className="font-semibold text-gray-800 dark:text-neutral-100">
										{auth.currentUser.displayName || "User"}
									</div>
									<div className="text-gray-500 dark:text-neutral-400 break-all text-sm">
										{auth.currentUser.email}
									</div>
									<div className="flex justify-start mt-4">
										<button
											onClick={handleSignOut}
											className="flex items-center gap-2 text-white bg-gray-800 dark:bg-neutral-700 hover:bg-red-600 dark:hover:bg-red-700 px-3 py-2 rounded-full text-xs sm:text-sm font-medium transition shadow-md hover:shadow-lg"
										>
											<svg
												xmlns="http://www.w3.org/2000/svg"
												className="w-4 h-4 sm:w-5 sm:h-5"
												fill="none"
												viewBox="0 0 24 24"
												stroke="currentColor"
												strokeWidth={2}
											>
												<path
													strokeLinecap="round"
													strokeLinejoin="round"
													d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1"
												/>
											</svg>
											<span>Sign Out</span>
										</button>
									</div>
									<div className="mt-4 pt-3 border-t border-gray-200 dark:border-neutral-700">
										<button
											onClick={() => {
												setUserToDelete(auth.currentUser);
												setShowPopup(false);
											}}
											className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline"
										>
											Hapus akun
										</button>
									</div>
								</div>
							</>
						)}
					</div>
				) : (
					<Link
						to="/login"
						className="inline-flex items-center gap-2 h-[38px] pl-2.5 pr-4 rounded-full text-sm font-semibold text-gray-700 dark:text-neutral-200 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 hover:text-indigo-600 dark:hover:text-indigo-300 hover:bg-neutral-50 dark:hover:bg-indigo-900/50 transition-all hover:scale-105 active:scale-95"
					>
						<span className="w-5 h-5 inline-flex items-center justify-center rounded-full bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400" aria-hidden="true">
							<X className="w-3 h-3" strokeWidth={3} />
						</span>
						<span><span className="hidden sm:inline">Belum login? </span>Masuk</span>
					</Link>
				)}
			</div>
			{userToDelete && (
				<DeleteAccountDialog user={userToDelete} onClose={() => setUserToDelete(null)} />
			)}
		</>
	);
}
