import RoleAxios from '#inertia/library/axios/system/role_axios'
import UserAxios from '#inertia/library/axios/system/user_axios'
import { handleFormError } from '#inertia/library/helpers/form_error'
import { useRouter } from '@adonisjs/inertia/react'
import { App, Card, Form } from 'antd'
import { useState } from 'react'
import {
  ButtonGroupAddComponent,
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
  password: string
  passwordConfirmation: string
}

export default function UserCreate() {
  const { message } = App.useApp()
  const router = useRouter()
  const [form] = Form.useForm<FormInput>()
  const [loading, setLoading] = useState(false)

  const userAxios = new UserAxios()
  const roleAxios = new RoleAxios()

  const [fetchRoleList] = selectAsync({
    format: formatCodeName,
    request: (search) => roleAxios.baseOptions({ search }),
  })

  const formSubmit = (inputs: FormInput) => {
    setLoading(true)

    userAxios
      .baseStore({
        firstName: inputs.firstName,
        lastName: inputs.lastName || null,
        email: inputs.email,
        password: inputs.password,
        roleIds: inputs.roleIds ?? [],
      })
      .then((response) => {
        message.success(response.data.message)
        router.visit(
          { route: 'web.system.user.edit', routeParams: { id: response.data.data.encryptionId } },
          { replace: true }
        )
      })
      .catch((error) => handleFormError(error, form, message))
      .finally(() => setLoading(false))
  }

  return (
    <Card>
      <Form {...formColLayout.default} form={form} onFinish={formSubmit}>
        <InputComponent label="First Name" name="firstName" required ruleMax={255} />
        <InputComponent label="Last Name" name="lastName" ruleMax={255} />
        <InputComponent label="Email" name="email" required ruleType="email" ruleMax={255} />
        <SelectAsyncComponent
          label="Roles"
          name="roleIds"
          mode="multiple"
          ruleType="array"
          fetchOptions={fetchRoleList}
        />
        <InputComponent
          password
          label="Password"
          name="password"
          required
          ruleMin={8}
          ruleMax={32}
        />
        <InputComponent
          password
          label="Password Confirmation"
          name="passwordConfirmation"
          required
          rules={[
            { required: true },
            ({ getFieldValue }) => ({
              validator: (_, value) =>
                !value || value === getFieldValue('password')
                  ? Promise.resolve()
                  : Promise.reject(new Error('The passwords do not match')),
            }),
          ]}
        />
        <ButtonGroupAddComponent
          showTextbutton
          formColLayout={formColLayout.default}
          onBack={() => window.history.back()}
          loading={loading}
        />
      </Form>
    </Card>
  )
}
