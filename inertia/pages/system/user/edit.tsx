import { permission } from '#domain/system/permission/permission_constant'
import UserPasswordTab from '#inertia/components/system/user/user_password_tab'
import UserProfileTab from '#inertia/components/system/user/user_profile_tab'
import { useAccess } from '#inertia/library/hooks/use_access'
import { type Data } from '@generated/data'
import { Card } from 'antd'
import { TabsComponent } from 'sti-antd-package'

export default function UserEdit({ user }: { user: Data.System.User }) {
  const { can } = useAccess()

  return (
    <Card>
      <TabsComponent
        centered
        tabs={[
          { key: 'profile', name: 'Profile', content: <UserProfileTab user={user} /> },
          ...(can(permission.userEdit)
            ? [
                {
                  key: 'change-password',
                  name: 'Change Password',
                  content: <UserPasswordTab user={user} />,
                },
              ]
            : []),
        ]}
      />
    </Card>
  )
}
