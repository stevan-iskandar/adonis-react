import { permission } from '#domain/system/permission/permission_constant'
import RoleAxios from '#inertia/library/axios/system/role_axios'
import UserAxios from '#inertia/library/axios/system/user_axios'
import { handleFormError } from '#inertia/library/helpers/form_error'
import { useAccess } from '#inertia/library/hooks/use_access'
import { type Data } from '@generated/data'
import { router } from '@inertiajs/react'
import { App, Form } from 'antd'
import { useCallback, useEffect, useState } from 'react'
import {
  ButtonGroupEditComponent,
  formatCodeName,
  formColLayout,
  InputComponent,
  selectAsync,
  SelectAsyncComponent,
} from 'sti-antd-package'

type FormInput = {
  firstName: string
  lastName?: string
  email: string
  roleIds?: number[]
}

type Props = {
  user: Data.System.User
}

export default function UserProfileTab({ user }: Props) {
  const { can } = useAccess()
  const { message } = App.useApp()
  const [form] = Form.useForm<FormInput>()
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(false)

  const userAxios = new UserAxios()
  const roleAxios = new RoleAxios()

  const [fetchRoleList, initRoleList] = selectAsync({
    format: formatCodeName,
    request: (search) => roleAxios.baseOptions({ search }),
    initData: user.roles ?? [],
  })

  /**
   * Puts the prop's values in the form: on mount, after a save reloads the
   * prop, and when an edit is cancelled.
   */
  const fill = useCallback(() => {
    form.resetFields()
    form.setFieldsValue({
      firstName: user.firstName,
      lastName: user.lastName ?? undefined,
      email: user.email,
      roleIds: user.roles?.map((role) => role.id),
    })
  }, [form, user])

  useEffect(fill, [fill])

  const formSubmit = (inputs: FormInput) => {
    setLoading(true)

    userAxios
      .baseUpdate(user.encryptionId, {
        firstName: inputs.firstName,
        lastName: inputs.lastName || null,
        email: inputs.email,
        roleIds: inputs.roleIds ?? [],
      })
      .then((response) => {
        message.success(response.data.message)
        setEditing(false)
        router.reload({ only: ['user'] })
      })
      .catch((error) => handleFormError(error, form, message))
      .finally(() => setLoading(false))
  }

  return (
    <Form {...formColLayout.default} form={form} onFinish={formSubmit}>
      <InputComponent
        label="First Name"
        name="firstName"
        required
        ruleMax={255}
        disabled={!editing}
      />
      <InputComponent label="Last Name" name="lastName" ruleMax={255} disabled={!editing} />
      <InputComponent
        label="Email"
        name="email"
        required
        ruleType="email"
        ruleMax={255}
        disabled={!editing}
      />
      <SelectAsyncComponent
        label="Roles"
        name="roleIds"
        mode="multiple"
        ruleType="array"
        disabled={!editing}
        fetchOptions={fetchRoleList}
        initOptions={initRoleList}
      />
      <ButtonGroupEditComponent
        showTextbutton
        formColLayout={formColLayout.default}
        onBack={() => window.history.back()}
        onCancel={fill}
        loading={loading}
        allowEdit={can(permission.userEdit)}
        editing={editing}
        setEditing={setEditing}
      />
    </Form>
  )
}
