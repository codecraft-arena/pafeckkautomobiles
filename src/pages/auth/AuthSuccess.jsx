import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Loader2 } from "lucide-react";

const AuthSuccess = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get("token");
    const userStr = params.get("user");

    if (token && userStr) {
      try {
        const user = JSON.parse(decodeURIComponent(userStr));
        login(token, user);
        navigate("/mon-compte");
      } catch (error) {
        console.error("Error parsing user data:", error);
        navigate("/connexion");
      }
    } else {
      navigate("/connexion");
    }
  }, [location, login, navigate]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
      <Loader2 className="animate-spin text-primary mb-4" size={48} />
      <h2 className="text-xl font-semibold">Authentification réussie...</h2>
      <p className="text-gray-500 mt-2">Nous vous redirigeons vers votre espace.</p>
    </div>
  );
};

export default AuthSuccess;
