// src/controllers/userController.ts
import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { sign } from "jsonwebtoken";
import md5 from "md5"; // pastikan sudah install: npm install md5

const prisma = new PrismaClient({ errorFormat: "pretty" });

const getSecretKey = (): string => {
  if (!process.env.SECRET) throw new Error("SECRET key is not set in .env file");
  return process.env.SECRET;
};

/** REGISTER */
export const registerUser = async (req: Request, res: Response) => {
  try {
    const { name, email, password, confirmPassword, phone, role } = req.body;

    // Validasi field wajib
    if (!name || !email || !password || !confirmPassword || !phone) {
      return res.status(400).json({ status: false, message: "Semua field wajib diisi" });
    }

    // Validasi email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ status: false, message: "Format email tidak valid" });
    }

    // Validasi password minimal 6 karakter
    if (password.length < 6) {
      return res.status(400).json({ status: false, message: "Password minimal 6 karakter" });
    }

    // Validasi konfirmasi password
    if (password !== confirmPassword) {
      return res.status(400).json({ status: false, message: "Password dan konfirmasi password tidak sama" });
    }

    // Validasi email unik
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ status: false, message: "Email sudah terdaftar" });
    }

    // Validasi role
    const allowedRoles = ["society", "owner"];
    const userRole = allowedRoles.includes(role) ? role : "society";

    // Hash password
    const hashedPassword = md5(password);

    // Simpan user
    const created = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        phone,
        role: userRole,
      },
      select: { id: true, name: true, email: true, phone: true, role: true },
    });

    return res.status(201).json({
      status: true,
      message: "User berhasil didaftarkan",
      data: created,
    });
  } catch (error) {
    return res.status(500).json({ status: false, message: (error as Error).message });
  }
};

/** LOGIN */
export const loginUser = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // Hash password dari input
    const hashedPassword = md5(password);

    // Cari user dengan email
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.password !== hashedPassword) {
      return res.status(401).json({ status: false, message: "Email atau password salah" });
    }

    const token = sign(
      { id: user.id, email: user.email, role: user.role },
      getSecretKey(),
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      status: true,
      message: "Login berhasil",
      token,
      data: { id: user.id, name: user.name, email: user.email, role: user.role, userPicture: user.userPicture },
    });
  } catch (error) {
    return res.status(500).json({ status: false, message: (error as Error).message });
  }
};

/** PROFILE DIRI SENDIRI */
export const getMyProfile = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;

    const user = await prisma.user.findUnique({
      where: { id: Number(userId) },
      select: { id: true, name: true, email: true, phone: true, role: true, userPicture: true },
    });

    if (!user) return res.status(404).json({ status: false, message: "User tidak ditemukan" });

    return res.json({ status: true, data: user });
  } catch (error) {
    return res.status(500).json({ status: false, message: "Gagal memuat profil" });
  }
};

/** UPDATE PROFIL DIRI SENDIRI */
export const updateMyProfile = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { name, email, phone } = req.body;
    const file = req.file;

    let updateData: any = { name, email, phone };

    if (file) {
      updateData.userPicture = file.filename;
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: { id: true, name: true, email: true, phone: true, role: true, userPicture: true },
    });

    return res.json({ status: true, message: "Profil berhasil diperbarui", data: updated });
  } catch (error) {
    return res.status(500).json({ status: false, message: (error as Error).message });
  }
};

/** UPDATE PASSWORD DIRI SENDIRI */
export const updateMyPassword = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { oldPassword, newPassword, confirmPassword } = req.body;

    // Validasi field wajib
    if (!oldPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ status: false, message: "Semua field password wajib diisi" });
    }

    // Validasi password baru minimal 6 karakter
    if (newPassword.length < 6) {
      return res.status(400).json({ status: false, message: "Password baru minimal 6 karakter" });
    }

    // Validasi konfirmasi password
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ status: false, message: "Password baru dan konfirmasi tidak sama" });
    }

    // Cari user dan validasi password lama
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ status: false, message: "User tidak ditemukan" });
    }

    const hashedOldPassword = md5(oldPassword);
    if (user.password !== hashedOldPassword) {
      return res.status(400).json({ status: false, message: "Password lama salah" });
    }

    // Hash password baru
    const hashedNewPassword = md5(newPassword);

    // Update password
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedNewPassword },
    });

    return res.json({ status: true, message: "Password berhasil diperbarui" });
  } catch (error) {
    return res.status(500).json({ status: false, message: (error as Error).message });
  }
};

/** HAPUS AKUN SENDIRI */
export const deleteMyAccount = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    await prisma.user.delete({ where: { id: userId } });
    return res.json({ status: true, message: "Akun kamu berhasil dihapus" });
  } catch (error) {
    return res.status(500).json({ status: false, message: (error as Error).message });
  }
};

/** OWNER MELIHAT SOCIETY YANG MENYEWA KOSNYA */
export const getMyTenants = async (req: Request, res: Response) => {
  try {
    const ownerId = (req as any).user.id;

    // Cari semua kos milik owner
    const kosList = await prisma.kos.findMany({
      where: { userId: ownerId },
      include: {
        book: {
          include: {
            user: { select: { id: true, name: true, email: true, phone: true } },
          },
        },
      },
    });

    const tenants = kosList.flatMap((kos) =>
      kos.book.map((b) => ({
        kosName: kos.name,
        tenant: b.user,
        status: b.status,
      }))
    );

    return res.json({ status: true, data: tenants });
  } catch (error) {
    return res.status(500).json({ status: false, message: (error as Error).message });
  }
};

/** SOCIETY MELIHAT OWNER KOS YANG IA SEWA DAN KOS LAINNYA DARI OWNER TERSEBUT */
export const getOwnerAndOtherKos = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;

    // Booking yang sedang/sudah disewa society ini
    const bookings = await prisma.book.findMany({
      where: { userId },
      include: {
        kos: {
          include: {
            user: true, // owner kos
          },
        },
      },
    });

    if (bookings.length === 0)
      return res.status(404).json({ status: false, message: "Kamu belum menyewa kos manapun" });

    const owner = bookings[0].kos.user;
    const ownerKosLain = await prisma.kos.findMany({
      where: { userId: owner.id },
      select: { id: true, name: true, address: true, pricePerMonth: true },
    });

    return res.json({
      status: true,
      owner: { id: owner.id, name: owner.name, email: owner.email, phone: owner.phone },
      otherKos: ownerKosLain,
    });
  } catch (error) {
    return res.status(500).json({ status: false, message: (error as Error).message });
  }
};


// // src/controllers/userController.ts
// import { Request, Response } from "express";
// import { PrismaClient } from "@prisma/client";
// import { sign } from "jsonwebtoken";

// const prisma = new PrismaClient({ errorFormat: "pretty" });

// const getSecretKey = (): string => {
//   if (!process.env.SECRET) {
//     throw new Error("SECRET key is not set in .env file");
//   }
//   return process.env.SECRET;
// };

// /** REGISTER */
// export const registerUser = async (req: Request, res: Response) => {
//   try {
//     const { name, email, password, phone, role } = req.body;

//     if (!email || !password || !name || !phone || !role) {
//       return res.status(400).json({ status: false, message: "Semua field wajib diisi" });
//     }

//     const existing = await prisma.user.findUnique({ where: { email } });
//     if (existing) {
//       return res.status(400).json({ status: false, message: "Email sudah terdaftar" });
//     }

//     const created = await prisma.user.create({
//       data: { name, email, password, phone, role },
//       select: { id: true, name: true, email: true, phone: true, role: true },
//     });

//     return res.status(201).json({
//       status: true,
//       message: "User berhasil didaftarkan",
//       data: created,
//     });
//   } catch (error) {
//     return res.status(500).json({ status: false, message: (error as Error).message });
//   }
// };


// /** LOGIN */
// export const loginUser = async (req: Request, res: Response) => {
//   try {
//     const { email, password } = req.body;

//     const user = await prisma.user.findUnique({ where: { email } });
//     if (!user || user.password !== password) {
//       return res.status(401).json({ status: false, message: "Email atau password salah" });
//     }

//     const token = sign(
//       { id: user.id, email: user.email, role: user.role },
//       getSecretKey(),
//       { expiresIn: "1d" }
//     );

//     return res.status(200).json({
//       status: true,
//       message: "Login berhasil",
//       token,
//       data: { id: user.id, name: user.name, email: user.email, role: user.role },
//     });
//   } catch (error) {
//     return res.status(500).json({ status: false, message: (error as Error).message });
//   }
// };

// /** READ ALL */
// export const getAllUsers = async (_req: Request, res: Response) => {
//   try {
//     const users = await prisma.user.findMany({
//       select: { id: true, name: true, email: true, phone: true, role: true },
//     });
//     return res.status(200).json({ status: true, data: users });
//   } catch {
//     return res.status(500).json({ status: false, message: "Gagal mengambil data user" });
//   }
// };

// /** READ BY ID */
// export const getUserById = async (req: Request, res: Response) => {
//   try {
//     const { id } = req.params;
//     const user = await prisma.user.findUnique({
//       where: { id: Number(id) },
//       select: { id: true, name: true, email: true, phone: true, role: true },
//     });
//     if (!user) return res.status(404).json({ status: false, message: "User tidak ditemukan" });
//     return res.status(200).json({ status: true, data: user });
//   } catch {
//     return res.status(500).json({ status: false, message: "Gagal mengambil user" });
//   }
// };

// /** UPDATE */
// export const updateUser = async (req: Request, res: Response) => {
//   try {
//     const { id } = req.params;
//     const { name, email, password, phone, role } = req.body;

//     const updated = await prisma.user.update({
//       where: { id: Number(id) },
//       data: { name, email, password, phone, role },
//       select: { id: true, name: true, email: true, phone: true, role: true },
//     });

//     return res.json({ status: true, message: "User berhasil diperbarui", data: updated });
//   } catch (error) {
//     return res.status(500).json({ status: false, message: (error as Error).message });
//   }
// };

// /** DELETE */
// export const deleteUser = async (req: Request, res: Response) => {
//   try {
//     const { id } = req.params;
//     await prisma.user.delete({ where: { id: Number(id) } });
//     return res.json({ status: true, message: "User berhasil dihapus" });
//   } catch (error) {
//     return res.status(500).json({ status: false, message: (error as Error).message });
//   }
// };