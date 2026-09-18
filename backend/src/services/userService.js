const bcrypt = require('bcrypt')

const prisma = require('../lib/prisma')

const auditService = require('./auditService')

const AUDIT_ACTIONS = require('../utils/auditActions')

const AUDIT_ENTITIES = require('../utils/auditEntities')
  
async function getUsers({
  page = 1,
  pageSize = 20,
  search,
  role,
  isActive,
}) {
  const where = {};

  if (search) {
    where.OR = [
      {
        name: {
          contains: search,
          mode: "insensitive",
        },
      },
      {
        email: {
          contains: search,
          mode: "insensitive",
        },
      },
    ];
  }

  if (role) {
    where.role = role;
  }

  if (typeof isActive === "boolean") {
    where.isActive = isActive;
  }

  const skip = (page - 1) * pageSize;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: pageSize,

      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },

      orderBy: {
        createdAt: "desc",
      },
    }),

    prisma.user.count({
      where,
    }),
  ]);

  return {
    users,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  };
}

async function createUser({
  name,
  email,
  password,
  role,
  auditContext,
}) {
  const existingUser = await prisma.user.findUnique({
    where: {
      email,
    },
  });

  if (existingUser) {
    const error = new Error(
      "A user with this email already exists"
    );

    error.statusCode = 409;

    throw error;
  }

  const passwordHash = await bcrypt.hash(
    password,
    12
  );

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: passwordHash,
      role,
    },

    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  await auditService.logAction({
    userId: auditContext.userId,
    userEmail: auditContext.userEmail,
    action:
      AUDIT_ACTIONS.CREATE_USER,

    entityType:
      AUDIT_ENTITIES.USER,

    entityId: user.id,

    ipAddress:
      auditContext.ipAddress,

    details: {
      email: user.email,
      role: user.role,
    },
  });

  return user;
}

async function updateUser({
  id,
  data,
  requesterId,
  auditContext,
}) {
  const existingUser = await prisma.user.findUnique({
    where: {
      id,
    },
  });

  if (!existingUser) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  if (
    data.email &&
    data.email !== existingUser.email
  ) {
    const emailOwner =
      await prisma.user.findUnique({
        where: {
          email: data.email,
        },
      });

    if (
      emailOwner &&
      emailOwner.id !== id
    ) {
      const error = new Error(
        "A user with this email already exists"
      );

      error.statusCode = 409;

      throw error;
    }
  }

  if (
    id === requesterId &&
    data.isActive === false
  ) {
    const error = new Error(
      "You cannot deactivate your own account"
    );

    error.statusCode = 400;

    throw error;
  }

  const removesAdminRole =
    existingUser.role === "admin" &&
    data.role &&
    data.role !== "admin";

  const deactivatesAdmin =
    existingUser.role === "admin" &&
    data.isActive === false;

  if (
    removesAdminRole ||
    deactivatesAdmin
  ) {
    const activeAdminCount =
      await prisma.user.count({
        where: {
          role: "admin",
          isActive: true,
        },
      });

    if (activeAdminCount <= 1) {
      const error = new Error(
        "The system must have at least one active administrator"
      );

      error.statusCode = 400;

      throw error;
    }
  }

  const user = await prisma.user.update({
    where: {
      id,
    },

    data,

    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  await auditService.logAction({
    userId: auditContext.userId,
    userEmail: auditContext.userEmail,
    action:
      AUDIT_ACTIONS.UPDATE_USER,

    entityType:
      AUDIT_ENTITIES.USER,

    entityId: user.id,

    ipAddress:
      auditContext.ipAddress,

    details: {
      changes: data,
    },
  });

  return user;
}

async function deactivateUser({
  id,
  requesterId,
  auditContext,
}) {
  const user = await prisma.user.findUnique({
    where: {
      id,
    },
  });

  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  if (id === requesterId) {
    const error = new Error(
      "You cannot deactivate your own account"
    );

    error.statusCode = 400;

    throw error;
  }

  if (
    user.role === "admin" &&
    user.isActive
  ) {
    const adminCount =
      await prisma.user.count({
        where: {
          role: "admin",
          isActive: true,
        },
      });

    if (adminCount <= 1) {
      const error = new Error(
        "The last active administrator cannot be deactivated"
      );

      error.statusCode = 400;

      throw error;
    }
  }

  const updatedUser =
    await prisma.user.update({
      where: {
        id,
      },

      data: {
        isActive: false,

        // Invalidate existing sessions
        tokenVersion: {
          increment: 1,
        },
      },

      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

  await auditService.logAction({
    userId: auditContext.userId,
    userEmail: auditContext.userEmail,
    action:
      AUDIT_ACTIONS.DEACTIVATE_USER,

    entityType:
      AUDIT_ENTITIES.USER,

    entityId: user.id,

    ipAddress:
      auditContext.ipAddress,
  });
}

async function resetUserPassword({
  id,
  newPassword,
  auditContext,
}) {
  const user = await prisma.user.findUnique({
    where: {
      id,
    },
  });

  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  const passwordHash =
    await bcrypt.hash(newPassword, 12);

  await prisma.user.update({
    where: {
      id,
    },

    data: {
      password: passwordHash,

      tokenVersion: {
        increment: 1,
      },
    },
  });

  await auditService.logAction({
    userId: auditContext.userId,
    userEmail: auditContext.userEmail,
    action: 
      AUDIT_ACTIONS.RESET_USER_PASSWORD,

    entityType:
      AUDIT_ENTITIES.USER,

    entityId: user.id,

    ipAddress:
      auditContext.ipAddress,
  });
}

async function changeOwnPassword({
  userId,
  currentPassword,
  newPassword,
  auditContext,
}) {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
  });

  if (!user || !user.isActive) {
    const error = new Error(
      "Authentication required"
    );

    error.statusCode = 401;

    throw error;
  }

  const validPassword =
    await bcrypt.compare(
      currentPassword,
      user.passwordHash
    );
  
  if (!validPassword) {
    const error = new Error(
      "Current password is incorrect"
    );

    error.statusCode = 401;

    throw error;
  }

  const passwordHash =
    await bcrypt.hash(newPassword, 12);

  await prisma.user.update({
    where: {
      id: userId,
    },

    data: {
      passwordHash: passwordHash,

      tokenVersion: {
        increment: 1,
      },
    },
  });

  await auditService.logAction({
    userId: auditContext.userId,
    userEmail: auditContext.userEmail,
    action: 
      AUDIT_ACTIONS.CHANGE_PASSWORD,

    entityType:
      AUDIT_ENTITIES.USER,

    entityId: user.id,

    ipAddress:
      auditContext.ipAddress,

    details: {
      method: "self_service",
    },
  });
}

module.exports = {
  getUsers,
  createUser,
  updateUser,
  deactivateUser,
  resetUserPassword,
  changeOwnPassword,
};
