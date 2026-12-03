import { permission } from '#domain/system/permission/permission_constant'
import { client } from '#inertia/client'
import UserAxios from '#inertia/library/axios/system/user_axios'
import { useAccess } from '#inertia/library/hooks/use_access'
import { Link, useRouter } from '@adonisjs/inertia/react'
import { type Data } from '@generated/data'
import { App, Button, Card, Space } from 'antd'
import { Edit, Eye, Trash } from 'lucide-react'
import { useRef } from 'react'
import {
  TableAsyncComponent,
  type TableAsyncComponentRef,
  type YajraColumn,
} from 'sti-antd-package'

export default function UserIndex() {
  const { can } = useAccess()
  const { modal, message } = App.useApp()
  const router = useRouter()
  const table = useRef<TableAsyncComponentRef>(null)

  const userAxios = new UserAxios()

  const allowEdit = can(permission.userEdit)
  const allowDelete = can(permission.userDelete)

  const confirmDelete = (user: Data.System.User) => {
    const userName = user.firstName + (user.lastName ? ` ${user.lastName}` : '')

    modal.confirm({
      title: 'Delete user',
      content: `Delete ${userName}? This cannot be undone from the panel.`,
      okText: 'Delete',
      okButtonProps: { danger: true },
      cancelText: 'Cancel',
      onOk: () =>
        userAxios
          .baseDelete(user.encryptionId)
          .then((response) => {
            message.success(response.data.message)
            table.current?.reload()
          })
          .catch((error) => {
            message.error(error?.response?.data?.message ?? 'Could not delete the user.')
          }),
    })
  }

  const columns: YajraColumn[] = [
    { title: 'First Name', dataIndex: 'firstName', searchable: true, width: 220 },
    { title: 'Last Name', dataIndex: 'lastName', searchable: true, width: 220 },
    { title: 'Email', dataIndex: 'email', searchable: true, width: 260 },
    {
      title: '',
      fixed: 'right',
      align: 'center',
      width: 110,
      render: (user: Data.System.User) => {
        return (
          <Space size="small">
            <Link route="web.system.user.edit" routeParams={{ id: user.encryptionId }}>
              <Button
                type="text"
                size="small"
                icon={allowEdit ? <Edit size="1em" /> : <Eye size="1em" />}
                aria-label={allowEdit ? 'Edit' : 'View'}
              />
            </Link>
            {allowDelete && (
              <Button
                type="text"
                size="small"
                danger
                icon={<Trash size="1em" />}
                aria-label="Delete"
                onClick={() => confirmDelete(user)}
              />
            )}
          </Space>
        )
      },
    },
  ]

  return (
    <>
      <Card>
        <TableAsyncComponent
          ref={table}
          search
          type="yajra"
          buttonReload={{ text: true }}
          buttonAdd={{
            ...(can(permission.userCreate) && {
              text: true,
              onClick: (event) => {
                event.preventDefault()
                router.visit({ route: 'web.system.user.create' })
              },
              href: client.getRoute('web.system.user.create', {}).url,
            }),
          }}
          columns={columns}
          request={(params: object) => userAxios.baseDataTable(params)}
        />
      </Card>
    </>
  )
}
