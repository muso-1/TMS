const PERMISSIONS = {

  LIST_USERS: [
    'admin'
  ],

  CREATE_USER: [
    'admin'
  ],

  UPDATE_USER: [
    'admin'
  ],

  DEACTIVATE_USER: [
    'admin'
  ],

  RESET_USER_PASSWORD: [
    'admin'
  ],

  CREATE_BILL: [
    'admin',
    'accountant',
    'user'
  ],

  UPDATE_BILL: [
    'admin',
    'accountant'
  ],

  DELETE_BILL: [
    'admin'
  ],

  VOID_BILL: [
    'admin'
  ],

  RECORD_PAYMENT: [
    'admin',
    'accountant'
  ],

  ALLOCATE_PAYMENT: [
    'admin',
    'accountant'
  ],

  REVERSE_PAYMENT: [
    'admin',
    'accountant'
  ],

  OVERRIDE_PAYMENT_ALLOCATION: [
    'admin'
  ],

  MANAGE_PAYMENT_POLICY: [
    'admin'
  ],

  VIEW_PAYMENT_POLICY: [
    'admin',
    'accountant'
  ],

  MANAGE_WATER_SERVICE: [
    'admin'
  ],

  VIEW_WATER_SERVICE: [
    'admin',
    'accountant'
  ],

  VIEW_REPORTS: [
    'admin',
    'accountant'
  ],

  MANAGE_USERS: [
    'admin'
  ],

  VIEW_SYSTEM_CONFIG: [
    'admin'
  ],
  
  MANAGE_SYSTEM_CONFIG: [
    'admin'
  ]

}

module.exports = PERMISSIONS