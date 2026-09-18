import {
  useMemo,
  useState,
} from 'react'

import {
  useQuery,
} from '@tanstack/react-query'

import Card from '../../components/ui/Card'

import Modal from '../../components/ui/Modal'

import Table from '../../components/ui/Table'

import { getAuditLogs } from '../../api/auditApi'

import { getUsers, } from '../../api/users' 

/*
|--------------------------------------------------------------------------
| Audit Constants
|--------------------------------------------------------------------------
*/

const AUDIT_ACTIONS = [
  'CREATE_USER',
  'UPDATE_USER',
  'DEACTIVATE_USER',
  'RESET_USER_PASSWORD',
  'CHANGE_PASSWORD',

  'CREATE_RENT_BILL',
  'VOID_RENT_BILL',

  'CREATE_WATER_BILL',
  'CREATE_wATER_BILLS',
  'VOID_WATER_BILL',

  'RECORD_PAYMENT',
  'AUTOMATIC_PAYMENT_ALLOCATION',
  'MANUAL_PAYMENT_ALLOCATION',
  'OVERRIDE_PAYMENT_ALLOCATION',
  'REVERSE_PAYMENT',

  'UPDATE_PAYMENT_POLICY',

  'DISCONNECT_WATER_SERVICE',
  'RECONNECT_WATER_SERVICE',

  'UPDATE_SETTINGS',
]

const AUDIT_ENTITIES = [
  'USER',
  'UNIT',
  'LEASE',
  'RENT_BILL',
  'WATER_BILL',
  'PAYMENT',
  'PAYMENT_ALLOCATION',
  'PAYMENT_POLICY',
  'SETTINGS',
]


/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

function formatDate(date) {
  if (!date) {
    return 'N/A'
  }

  return new Intl.DateTimeFormat(
    'en-KE',
    {
      dateStyle: 'medium',
      timeStyle: 'short',
    }
  ).format(new Date(date))
}


function formatAction(action) {
  if (!action) {
    return 'N/A'
  }

  return action
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, char => char.toUpperCase())
}


function formatEntity(entityType, entityId) {
  if (!entityType) {
    return 'N/A'
  }

  if (!entityId) {
    return entityType
  }

  return `${entityType} #${entityId}`
}


function formatDetails(details) {
  if (
    details === null ||
    details === undefined
  ) {
    return 'No details available'
  }

  if (
    typeof details === 'string'
  ) {
    return details
  }

  return JSON.stringify(
    details,
    null,
    2
  )
}


/*
|--------------------------------------------------------------------------
| Audit Page
|--------------------------------------------------------------------------
*/

export default function Audit() {

  /*
  |--------------------------------------------------------------------------
  | Filter State
  |--------------------------------------------------------------------------
  */

  const [userId, setUserId] = useState('')

  const [action, setAction] = useState('')

  const [entityType, setEntityType] = useState('')

  const [startDate, setStartDate] = useState('')

  const [endDate, setEndDate] = useState('')


  /*
  |--------------------------------------------------------------------------
  | Pagination State
  |--------------------------------------------------------------------------
  */

  const [page, setPage] = useState(1)

  const [pageSize, setPageSize] = useState(25)


  /*
  |--------------------------------------------------------------------------
  | Details Modal
  |--------------------------------------------------------------------------
  */

  const [selectedAudit, setSelectedAudit] = useState(null)


  /*
  |--------------------------------------------------------------------------
  | Users
  |
  | Re-use the existing users endpoint so that the User filter
  | contains actual users rather than hardcoded names.
  |--------------------------------------------------------------------------
  */

  const {
    data: usersResponse,
    isLoading: usersLoading,
  } = useQuery({
    queryKey: ['auditUsers'],

    queryFn: () =>
      getUsers({
        page: 1,
        pageSize: 100,
      }),
  })


  /*
  |--------------------------------------------------------------------------
  | Extract Users
  |--------------------------------------------------------------------------
  */

  const users = usersResponse?.users ?? []


  /*
  |--------------------------------------------------------------------------
  | Audit Query Parameters
  |--------------------------------------------------------------------------
  */

  const auditParams = useMemo(() => {

    const params = {
      page,
      pageSize,
    }


    if (userId) {
      params.userId = Number(userId)
    }


    if (action) {
      params.action = action
    }


    if (entityType) {
      params.entityType = entityType
    }


    /*
    |--------------------------------------------------------------------------
    | Convert date-only input into ISO values.
    |
    | Start:
    | 00:00:00
    |
    | End:
    | 23:59:59.999
    |--------------------------------------------------------------------------
    */

    if (startDate) {
      params.startDate =
        `${startDate}T00:00:00.000Z`
    }


    if (endDate) {
      params.endDate =
        `${endDate}T23:59:59.999Z`
    }


    return params

  }, [
    userId,
    action,
    entityType,
    startDate,
    endDate,
    page,
    pageSize,
  ])


  /*
  |--------------------------------------------------------------------------
  | Audit Logs Query
  |--------------------------------------------------------------------------
  */

  const {
    data: auditResponse,
    isLoading: auditLoading,
    isFetching: auditFetching,
    isError: auditError,
    error,
    refetch,
  } = useQuery({
    queryKey: [
      'auditLogs',
      auditParams,
    ],

    queryFn: () => {
      return getAuditLogs(
        auditParams
      )
    },

    /*
     * Keeps the previous page visible while
     * React Query loads the next page.
     */
    placeholderData: previousData =>
      previousData,
  })


  /*
  |--------------------------------------------------------------------------
  | Extract Audit Data
  |--------------------------------------------------------------------------
  */

  const auditLogs = useMemo(() => {

    if (!auditResponse) {
      return []
    }

    if (Array.isArray(auditResponse)) {
      return auditResponse
    }

    if (Array.isArray(auditResponse.data)) {
      return auditResponse.data
    }

    return []

  }, [auditResponse])


  /*
  |--------------------------------------------------------------------------
  | Pagination Information
  |--------------------------------------------------------------------------
  */

  const pagination =
    auditResponse?.pagination || {}


  const total =
    pagination.total ?? 0


  const totalPages =
    pagination.totalPages ??
    Math.ceil(
      total / pageSize
    )


  /*
  |--------------------------------------------------------------------------
  | Display Range
  |--------------------------------------------------------------------------
  */

  const firstRecord =
    total === 0
      ? 0
      : ((page - 1) * pageSize) + 1


  const lastRecord =
    Math.min(
      page * pageSize,
      total
    )


  /*
  |--------------------------------------------------------------------------
  | Filter Handlers
  |--------------------------------------------------------------------------
  */

  function handleUserChange(event) {
    setUserId(
      event.target.value
    )

    setPage(1)
  }


  function handleActionChange(event) {
    setAction(
      event.target.value
    )

    setPage(1)
  }


  function handleEntityChange(event) {
    setEntityType(
      event.target.value
    )

    setPage(1)
  }


  function handleStartDateChange(event) {
    setStartDate(
      event.target.value
    )

    setPage(1)
  }


  function handleEndDateChange(event) {
    setEndDate(
      event.target.value
    )

    setPage(1)
  }


  /*
  |--------------------------------------------------------------------------
  | Clear Filters
  |--------------------------------------------------------------------------
  */

  function clearFilters() {

    setUserId('')

    setAction('')

    setEntityType('')

    setStartDate('')

    setEndDate('')

    setPage(1)
  }


  /*
  |--------------------------------------------------------------------------
  | Page Size
  |--------------------------------------------------------------------------
  */

  function handlePageSizeChange(event) {

    setPageSize(
      Number(event.target.value)
    )

    setPage(1)
  }


  /*
  |--------------------------------------------------------------------------
  | Pagination
  |--------------------------------------------------------------------------
  */

  function goToPreviousPage() {

    if (page <= 1) {
      return
    }

    setPage(
      previousPage => previousPage - 1
    )
  }


  function goToNextPage() {

    if (page >= totalPages) {
      return
    }

    setPage(
      previousPage => previousPage + 1
    )
  }


  function goToPage(pageNumber) {

    if (
      pageNumber < 1 ||
      pageNumber > totalPages
    ) {
      return
    }

    setPage(pageNumber)
  }


  /*
  |--------------------------------------------------------------------------
  | Generate Pagination Numbers
  |--------------------------------------------------------------------------
  */

  const pageNumbers = useMemo(() => {

    if (totalPages <= 1) {
      return []
    }

    const pages = []

    const start = Math.max(
      1,
      page - 2
    )

    const end = Math.min(
      totalPages,
      page + 2
    )


    for (
      let number = start;
      number <= end;
      number++
    ) {
      pages.push(number)
    }


    return pages

  }, [
    page,
    totalPages,
  ])


  /*
  |--------------------------------------------------------------------------
  | Table Columns
  |--------------------------------------------------------------------------
  */

  const columns = useMemo(() => [

    {
      key: 'createdAt',

      header: 'Date / Time',

      cell: audit => (
        <span>
          {formatDate(
            audit.createdAt
          )}
        </span>
      ),
    },


    {
      key: 'user',

      header: 'User',

      cell: audit => (
        <span>
          {
            audit.user?.name ||
            audit.user?.email ||
            'System'
          }
        </span>
      ),
    },


    {
      key: 'action',

      header: 'Action',

      cell: audit => (
        <span>
          {formatAction(
            audit.action
          )}
        </span>
      ),
    },


    {
      key: 'entity',

      header: 'Entity',

      cell: audit => (
        <span>
          {formatEntity(
            audit.entityType,
            audit.entityId
          )}
        </span>
      ),
    },


    {
      key: 'ipAddress',

      header: 'IP Address',

      cell: audit => (
        <span>
          {audit.ipAddress || 'N/A'}
        </span>
      ),
    },


    {
      key: 'details',

      header: 'Details',

      cell: audit => (
        <button
          type="button"
          onClick={() => {
            setSelectedAudit(audit)
          }}
          className="
            text-sm
            font-medium
            text-blue-600
            hover:text-blue-800
            hover:underline
          "
        >
          View
        </button>
      ),
    },

  ], [])


  /*
  |--------------------------------------------------------------------------
  | Error Message
  |--------------------------------------------------------------------------
  */

  let errorMessage =
    'Unable to load audit logs. Please try again.'


  if (
    error?.response?.status === 403
  ) {
    errorMessage =
      'You do not have permission to view audit logs.'
  }


  /*
  |--------------------------------------------------------------------------
  | Render
  |--------------------------------------------------------------------------
  */

  return (
    <div className="space-y-6">

      {/* --------------------------------------------------------------- */}
      {/* Page Header                                                     */}
      {/* --------------------------------------------------------------- */}

      <div>

        <h1
          className="
            text-2xl
            font-semibold
            text-gray-900
          "
        >
          Audit Logs
        </h1>

        <p
          className="
            mt-1
            text-sm
            text-gray-500
          "
        >
          Review administrative and system activity.
        </p>

      </div>


      {/* --------------------------------------------------------------- */}
      {/* Filters                                                          */}
      {/* --------------------------------------------------------------- */}

      <Card
        title="Filters"
      >

        <div
          className="
            grid
            grid-cols-1
            gap-4
            md:grid-cols-2
            lg:grid-cols-5
          "
        >

          {/* User */}

          <div>

            <label
              htmlFor="audit-user"
              className="
                mb-1
                block
                text-sm
                font-medium
                text-gray-700
              "
            >
              User
            </label>

            <select
              id="audit-user"
              value={userId}
              onChange={handleUserChange}
              disabled={usersLoading}
              className="
                w-full
                rounded-md
                border
                border-gray-300
                bg-white
                px-3
                py-2
                text-sm
                text-gray-900
                shadow-sm
                focus:border-blue-500
                focus:outline-none
                focus:ring-1
                focus:ring-blue-500
              "
            >

              <option value="">
                All Users
              </option>

              {users.map(user => (

                <option
                  key={user.id}
                  value={user.id}
                >
                  {
                    user.name ||
                    user.email
                  }
                </option>

              ))}

            </select>

          </div>


          {/* Action */}

          <div>

            <label
              htmlFor="audit-action"
              className="
                mb-1
                block
                text-sm
                font-medium
                text-gray-700
              "
            >
              Action
            </label>

            <select
              id="audit-action"
              value={action}
              onChange={handleActionChange}
              className="
                w-full
                rounded-md
                border
                border-gray-300
                bg-white
                px-3
                py-2
                text-sm
                text-gray-900
                shadow-sm
                focus:border-blue-500
                focus:outline-none
                focus:ring-1
                focus:ring-blue-500
              "
            >

              <option value="">
                All Actions
              </option>

              {AUDIT_ACTIONS.map(
                auditAction => (

                  <option
                    key={auditAction}
                    value={auditAction}
                  >
                    {formatAction(
                      auditAction
                    )}
                  </option>

                )
              )}

            </select>

          </div>


          {/* Entity */}

          <div>

            <label
              htmlFor="audit-entity"
              className="
                mb-1
                block
                text-sm
                font-medium
                text-gray-700
              "
            >
              Entity
            </label>

            <select
              id="audit-entity"
              value={entityType}
              onChange={handleEntityChange}
              className="
                w-full
                rounded-md
                border
                border-gray-300
                bg-white
                px-3
                py-2
                text-sm
                text-gray-900
                shadow-sm
                focus:border-blue-500
                focus:outline-none
                focus:ring-1
                focus:ring-blue-500
              "
            >

              <option value="">
                All Entities
              </option>

              {AUDIT_ENTITIES.map(
                entity => (

                  <option
                    key={entity}
                    value={entity}
                  >
                    {formatAction(
                      entity
                    )}
                  </option>

                )
              )}

            </select>

          </div>


          {/* Start Date */}

          <div>

            <label
              htmlFor="audit-start-date"
              className="
                mb-1
                block
                text-sm
                font-medium
                text-gray-700
              "
            >
              From
            </label>

            <input
              id="audit-start-date"
              type="date"
              value={startDate}
              onChange={handleStartDateChange}
              max={endDate || undefined}
              className="
                w-full
                rounded-md
                border
                border-gray-300
                bg-white
                px-3
                py-2
                text-sm
                text-gray-900
                shadow-sm
                focus:border-blue-500
                focus:outline-none
                focus:ring-1
                focus:ring-blue-500
              "
            />

          </div>


          {/* End Date */}

          <div>

            <label
              htmlFor="audit-end-date"
              className="
                mb-1
                block
                text-sm
                font-medium
                text-gray-700
              "
            >
              To
            </label>

            <input
              id="audit-end-date"
              type="date"
              value={endDate}
              onChange={handleEndDateChange}
              min={startDate || undefined}
              className="
                w-full
                rounded-md
                border
                border-gray-300
                bg-white
                px-3
                py-2
                text-sm
                text-gray-900
                shadow-sm
                focus:border-blue-500
                focus:outline-none
                focus:ring-1
                focus:ring-blue-500
              "
            />

          </div>

        </div>


        {/* Filter Actions */}

        <div
          className="
            mt-4
            flex
            items-center
            justify-end
            gap-3
          "
        >

          <button
            type="button"
            onClick={clearFilters}
            className="
              rounded-md
              border
              border-gray-300
              bg-white
              px-4
              py-2
              text-sm
              font-medium
              text-gray-700
              hover:bg-gray-50
            "
          >
            Clear Filters
          </button>

        </div>

      </Card>


      {/* --------------------------------------------------------------- */}
      {/* Audit Table                                                      */}
      {/* --------------------------------------------------------------- */}

      <Card
        title="Audit Activity"
      >

        {/* Loading */}

        {auditLoading && (

          <div
            className="
              py-10
              text-center
              text-sm
              text-gray-500
            "
          >
            Loading audit records...
          </div>

        )}


        {/* Error */}

        {auditError && !auditLoading && (

          <div
            className="
              rounded-md
              border
              border-red-200
              bg-red-50
              p-4
            "
          >

            <p
              className="
                text-sm
                text-red-700
              "
            >
              {errorMessage}
            </p>

            <button
              type="button"
              onClick={() => refetch()}
              className="
                mt-3
                text-sm
                font-medium
                text-red-700
                underline
                hover:text-red-900
              "
            >
              Try again
            </button>

          </div>

        )}


        {/* Empty State */}

        {!auditLoading &&
          !auditError &&
          auditLogs.length === 0 && (

            <div
              className="
                py-10
                text-center
              "
            >

              <p
                className="
                  text-sm
                  font-medium
                  text-gray-700
                "
              >
                No audit records found.
              </p>

              <p
                className="
                  mt-1
                  text-sm
                  text-gray-500
                "
              >
                Try changing or clearing your filters.
              </p>

            </div>

          )}


        {/* Table */}

        {!auditError &&
          auditLogs.length > 0 && (

            <>
              <Table
                columns={columns}
                data={auditLogs}
              />


              {/* ----------------------------------------------------- */}
              {/* Table Footer                                            */}
              {/* ----------------------------------------------------- */}

              <div
                className="
                  mt-4
                  flex
                  flex-col
                  gap-4
                  border-t
                  border-gray-200
                  pt-4
                  sm:flex-row
                  sm:items-center
                  sm:justify-between
                "
              >

                {/* Record Count */}

                <div
                  className="
                    text-sm
                    text-gray-500
                  "
                >
                  Showing{' '}

                  <span
                    className="
                      font-medium
                      text-gray-700
                    "
                  >
                    {firstRecord}
                  </span>

                  {' '}–{' '}

                  <span
                    className="
                      font-medium
                      text-gray-700
                    "
                  >
                    {lastRecord}
                  </span>

                  {' '}of{' '}

                  <span
                    className="
                      font-medium
                      text-gray-700
                    "
                  >
                    {total}
                  </span>

                </div>


                {/* Page Size */}

                <div
                  className="
                    flex
                    items-center
                    gap-2
                  "
                >

                  <label
                    htmlFor="audit-page-size"
                    className="
                      text-sm
                      text-gray-500
                    "
                  >
                    Rows:
                  </label>

                  <select
                    id="audit-page-size"
                    value={pageSize}
                    onChange={handlePageSizeChange}
                    className="
                      rounded-md
                      border
                      border-gray-300
                      bg-white
                      px-2
                      py-1
                      text-sm
                    "
                  >

                    <option value={25}>
                      25
                    </option>

                    <option value={50}>
                      50
                    </option>

                    <option value={100}>
                      100
                    </option>

                  </select>

                </div>


                {/* Pagination */}

                <div
                  className="
                    flex
                    items-center
                    gap-1
                  "
                >

                  {/* Previous */}

                  <button
                    type="button"
                    onClick={goToPreviousPage}
                    disabled={page === 1}
                    className="
                      rounded-md
                      border
                      border-gray-300
                      px-3
                      py-1.5
                      text-sm
                      font-medium
                      text-gray-700
                      hover:bg-gray-50
                      disabled:cursor-not-allowed
                      disabled:opacity-50
                    "
                  >
                    Previous
                  </button>


                  {/* Page Numbers */}

                  {pageNumbers.map(
                    pageNumber => (

                      <button
                        key={pageNumber}
                        type="button"
                        onClick={() => {
                          goToPage(
                            pageNumber
                          )
                        }}
                        className={`
                          rounded-md
                          px-3
                          py-1.5
                          text-sm
                          font-medium
                          ${
                            pageNumber === page
                              ? `
                                bg-blue-600
                                text-white
                              `
                              : `
                                border
                                border-gray-300
                                text-gray-700
                                hover:bg-gray-50
                              `
                          }
                        `}
                      >
                        {pageNumber}
                      </button>

                    )
                  )}


                  {/* Next */}

                  <button
                    type="button"
                    onClick={goToNextPage}
                    disabled={
                      page >= totalPages
                    }
                    className="
                      rounded-md
                      border
                      border-gray-300
                      px-3
                      py-1.5
                      text-sm
                      font-medium
                      text-gray-700
                      hover:bg-gray-50
                      disabled:cursor-not-allowed
                      disabled:opacity-50
                    "
                  >
                    Next
                  </button>

                </div>

              </div>


              {/* Background Fetch Indicator */}

              {auditFetching &&
                !auditLoading && (

                  <p
                    className="
                      mt-2
                      text-right
                      text-xs
                      text-gray-400
                    "
                  >
                    Updating...
                  </p>

                )}

            </>

          )}

      </Card>


      {/* --------------------------------------------------------------- */}
      {/* Audit Details Modal                                             */}
      {/* --------------------------------------------------------------- */}

      <Modal
        title="Audit Event"
        open={
          selectedAudit !== null
        }
        onClose={() => {
          setSelectedAudit(null)
        }}
      >

        {selectedAudit && (

          <div className="space-y-5">

            {/* User */}

            <div>

              <p
                className="
                  text-xs
                  font-medium
                  uppercase
                  tracking-wide
                  text-gray-500
                "
              >
                User
              </p>

              <p
                className="
                  mt-1
                  text-sm
                  text-gray-900
                "
              >
                {
                  selectedAudit.user?.name ||
                  selectedAudit.user?.email ||
                  'System'
                }
              </p>

            </div>


            {/* Action */}

            <div>

              <p
                className="
                  text-xs
                  font-medium
                  uppercase
                  tracking-wide
                  text-gray-500
                "
              >
                Action
              </p>

              <p
                className="
                  mt-1
                  text-sm
                  font-medium
                  text-gray-900
                "
              >
                {formatAction(
                  selectedAudit.action
                )}
              </p>

            </div>


            {/* Entity */}

            <div>

              <p
                className="
                  text-xs
                  font-medium
                  uppercase
                  tracking-wide
                  text-gray-500
                "
              >
                Entity
              </p>

              <p
                className="
                  mt-1
                  text-sm
                  text-gray-900
                "
              >
                {formatEntity(
                  selectedAudit.entityType,
                  selectedAudit.entityId
                )}
              </p>

            </div>


            {/* Date */}

            <div>

              <p
                className="
                  text-xs
                  font-medium
                  uppercase
                  tracking-wide
                  text-gray-500
                "
              >
                Date / Time
              </p>

              <p
                className="
                  mt-1
                  text-sm
                  text-gray-900
                "
              >
                {formatDate(
                  selectedAudit.createdAt
                )}
              </p>

            </div>


            {/* IP Address */}

            <div>

              <p
                className="
                  text-xs
                  font-medium
                  uppercase
                  tracking-wide
                  text-gray-500
                "
              >
                IP Address
              </p>

              <p
                className="
                  mt-1
                  text-sm
                  text-gray-900
                "
              >
                {
                  selectedAudit.ipAddress ||
                  'N/A'
                }
              </p>

            </div>


            {/* Details */}

            <div>

              <p
                className="
                  text-xs
                  font-medium
                  uppercase
                  tracking-wide
                  text-gray-500
                "
              >
                Details
              </p>

              <pre
                className="
                  mt-2
                  max-h-80
                  overflow-auto
                  rounded-md
                  bg-gray-50
                  p-4
                  text-xs
                  leading-relaxed
                  text-gray-700
                "
              >
                {formatDetails(
                  selectedAudit.details
                )}
              </pre>

            </div>

          </div>

        )}

      </Modal>

    </div>
  )
}

