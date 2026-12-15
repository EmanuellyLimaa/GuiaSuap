
from django.urls import path
from . import views

urlpatterns = [
    path('', views.inicio, name='inicio'),
    path('sobre/', views.sobre, name='sobre'),
    path('cadastro/', views.cadastro, name='cadastro'),
    path('login/', views.login, name='login'),
    path('login_administrador/', views.login_administrador, name='login_administrador'),
    path('tutoriais/', views.tutoriais, name='tutoriais'),
    path('logout/', views.logout_usuarios, name='logout'),
    path('tutoriais/ajax/', views.ajax_tutoriais, name='ajax_tutoriais'),
    path('cadastro_administrador/', views.cadastro_administrador, name='cadastro_administrador'),


    # Gerenciamento de tutoriais pelo administrador
    path('administrador/tutoriais/', views.gerenciar_tutoriais, name='gerenciar_tutoriais'),
    path('administrador/tutoriais/novo/', views.criar_tutoriais, name='criar_tutoriais'),
    path('administrador/tutoriais/<int:pk>/editar/', views.editar_tutorial, name='editar_tutorial'),
    path('administrador/tutoriais/<int:pk>/excluir/', views.excluir_tutorial, name='excluir_tutorial'),


    # Interações dos alunos com os tutoriais
    path('tutoriais/comentar/', views.adicionar_comentario, name='adicionar_comentario'),
    path('tutoriais/editar-comentario/', views.editar_comentario, name='editar_comentario'),
    path('tutoriais/excluir-comentario/', views.excluir_comentario, name='excluir_comentario'),
    path('tutoriais/curtir/', views.alternar_curtida, name='alternar_curtida'),

    path('tutoriais/', views.tutoriais, name='tutoriais'),
    path('tutoriais/ajax/', views.ajax_tutoriais, name='ajax_tutoriais'),
]