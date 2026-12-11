from django.db import migrations, models


def marcar_superusuarios_como_admin(apps, schema_editor):
    User = apps.get_model("accounts", "User")
    User.objects.filter(is_superuser=True).update(tipo="admin")


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="user",
            name="tipo",
            field=models.CharField(
                choices=[("admin", "Administrador"), ("cliente", "Cliente")],
                db_index=True,
                default="cliente",
                help_text="Solo los administradores pueden iniciar sesión en el panel.",
                max_length=10,
                verbose_name="tipo de usuario",
            ),
        ),
        migrations.RunPython(marcar_superusuarios_como_admin, migrations.RunPython.noop),
    ]
